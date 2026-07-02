"use client";

import React, { FormEvent, useState } from "react";
import { Input, Button } from "@roketid/windmill-react-ui";
import {
  UserPlus,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Users,
  Calendar,
  MapPin,
  Clock,
  ArrowLeft,
  Sparkles,
} from "lucide-react";
import toast from "react-hot-toast";

import api from "../../lib/api";

// ─── Brand color ────────────────────────────────────────────────────────────
// Single source of truth for the accent color used throughout this form.
const BRAND = "#8892E7";

// ─── Types ────────────────────────────────────────────────────────────────────

type FormData = {
  fullName: string;
  email: string;
  phoneNumber: string;
  ageRange: string;
  gender: string;
  description: string;
  attending: string;
  hearAbout: string;
  photoConsent: string;
};

type FormErrors = Partial<Record<keyof FormData, string>>;

type ApiSuccess<T> = {
  success: true;
  message: string;
  data: T;
};

type RegistrationResponse = {
  referenceNumber: string;
  fullName: string;
  email: string;
};

// ─── Constants ────────────────────────────────────────────────────────────────

const AGE_RANGES = ["Under 18", "18-24", "25-30", "31-40", "Above 40"];

const GENDERS = ["Female", "Male", "Prefer not to say"];

const DESCRIPTIONS = [
  "Student",
  "Young professional",
  "Entrepreneur",
  "Volunteer",
  "Creative",
  "NGO / Development sector worker",
  "Health professional",
  "Educator",
  "Government / Public sector representative",
  "Media",
  "Other",
];

const ATTENDING_OPTIONS = ["Yes", "Maybe"];

const HEAR_ABOUT_OPTIONS = [
  "Instagram",
  "WhatsApp",
  "Friend/Family",
  "School",
  "Organisation",
  "Invitation",
  "Other",
];

const CONSENT_OPTIONS = ["Yes", "No"];

const EMPTY_FORM: FormData = {
  fullName: "",
  email: "",
  phoneNumber: "",
  ageRange: "",
  gender: "",
  description: "",
  attending: "",
  hearAbout: "",
  photoConsent: "",
};

// ─── Helper Components ─────────────────────────────────────────────────────

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="mt-1.5 text-xs text-red-600 dark:text-red-400 flex items-center gap-1">
      <AlertCircle className="w-3 h-3 shrink-0" />
      {message}
    </p>
  );
}

function PillGroup({
  options,
  value,
  onChange,
  columns = false,
}: {
  options: string[];
  value: string;
  onChange: (v: string) => void;
  columns?: boolean;
}) {
  return (
    <div className={columns ? "grid grid-cols-1 sm:grid-cols-2 gap-3" : "flex flex-wrap gap-3"}>
      {options.map((option) => {
        const selected = value === option;
        return (
          <button
            key={option}
            type="button"
            onClick={() => onChange(option)}
            style={
              selected
                ? { borderColor: BRAND, backgroundColor: `${BRAND}1A`, color: BRAND }
                : undefined
            }
            className={`inline-flex items-center gap-2 px-5 py-3 rounded-full border-2 text-sm font-semibold transition-colors duration-150 text-left ${
              selected
                ? ""
                : "border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-400 hover:border-gray-400"
            }`}
          >
            <span
              style={
                selected
                  ? { borderColor: BRAND, backgroundColor: BRAND }
                  : undefined
              }
              className={`w-3.5 h-3.5 rounded-full border-2 flex-shrink-0 flex items-center justify-center transition-colors ${
                selected ? "" : "border-gray-300 dark:border-gray-500"
              }`}
            >
              {selected && <span className="w-1.5 h-1.5 rounded-full bg-white block" />}
            </span>
            {option}
          </button>
        );
      })}
    </div>
  );
}

function EventDetail({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <div className="p-2 rounded-xl bg-white/15">
        <Icon className="w-4 h-4" />
      </div>
      <div>
        <p className="text-[11px] uppercase tracking-wider text-white/70">{label}</p>
        <p className="text-sm font-semibold">{value}</p>
      </div>
    </div>
  );
}

// ─── Main Registration Page ─────────────────────────────────────────────

export default function RegistrationPage() {
  const [formData, setFormData] = useState<FormData>(EMPTY_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const resetForm = () => {
    setFormData(EMPTY_FORM);
    setErrors({});
    setSubmitted(false);
    setSubmitting(false);
  };

  function update<K extends keyof FormData>(key: K, value: FormData[K]) {
    setFormData((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  function validate(): boolean {
    const newErrors: FormErrors = {};

    if (!formData.fullName.trim()) newErrors.fullName = "Full name is required.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email))
      newErrors.email = "Please enter a valid email address.";
    if (formData.phoneNumber.trim().length < 8)
      newErrors.phoneNumber = "Please enter a valid phone/WhatsApp number.";
    if (!formData.ageRange) newErrors.ageRange = "Please select your age range.";
    if (!formData.gender) newErrors.gender = "Please select an option.";
    if (!formData.description) newErrors.description = "Please select the option that best describes you.";
    if (!formData.attending) newErrors.attending = "Please let us know if you'll be attending.";
    if (!formData.hearAbout) newErrors.hearAbout = "Please select how you heard about this event.";
    if (!formData.photoConsent) newErrors.photoConsent = "Please indicate your consent.";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!validate()) {
      toast.error("Please complete all required fields.");
      return;
    }

    try {
      setSubmitting(true);

      const payload = {
        fullName: formData.fullName.trim(),
        email: formData.email.trim(),
        phoneNumber: formData.phoneNumber.trim(),
        ageRange: formData.ageRange,
        gender: formData.gender,
        description: formData.description,
        attending: formData.attending,
        hearAbout: formData.hearAbout,
        photoConsent: formData.photoConsent,
      };

      const { data } = await api.post<ApiSuccess<RegistrationResponse>>(
        "/events/living-room-conversation/register",
        payload
      );

      toast.success(data.message || "Registration successful!");
      setSubmitted(true);
    } catch (err: any) {
      const validationErrors = err?.response?.data?.errors;
      let message = err?.response?.data?.message || "Registration failed. Please try again.";

      if (validationErrors && typeof validationErrors === "object") {
        const firstKey = Object.keys(validationErrors)[0];
        if (firstKey && validationErrors[firstKey]?.[0]) {
          message = validationErrors[firstKey][0];
        }
      }

      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  // ── Success screen ────────────────────────────────────────

  if (submitted) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center px-4">
        <div className="text-center max-w-md mx-auto">
          <div
            className="w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6"
            style={{ backgroundColor: `${BRAND}1F` }}
          >
            <CheckCircle2 className="w-12 h-12" style={{ color: BRAND }} />
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white mb-3">
            You&apos;re Registered!
          </h2>
          <p className="text-gray-500 dark:text-gray-400 leading-relaxed mb-8">
            Thank you for confirming your interest in The Living Room Conversation. Your ticket
            and venue details will be emailed to you shortly.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button
              onClick={() => {
                resetForm();
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              style={{ backgroundColor: BRAND }}
              className="rounded-2xl h-12 px-6 border-0 transition-opacity hover:opacity-90"
            >
              <span className="inline-flex items-center gap-2 font-semibold">
                <ArrowLeft className="w-4 h-4" />
                Register Another Person
              </span>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // ── Main render ───────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8 px-4 sm:px-6">
      <div className="max-w-4xl mx-auto">
        {/* Logo & Header Section */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-3 mb-4">
            <div className="p-3 rounded-2xl" style={{ backgroundColor: BRAND }}>
              <Sparkles className="w-8 h-8 text-white" />
            </div>
            <div className="text-left">
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white tracking-tight">
                High on Life, Not on Drugs
              </h1>
              <p className="text-sm font-medium" style={{ color: BRAND }}>
                The Living Room Conversation — Registration
              </p>
            </div>
          </div>
        </div>

        {/* Hero Description */}
        <div
          className="relative mb-10 overflow-hidden rounded-3xl p-8 text-white"
          style={{ backgroundColor: BRAND }}
        >
          <div className="relative">
            <p className="text-sm font-medium uppercase tracking-wider text-white/70 mb-2">
              About This Event
            </p>
            <p className="text-white/90 leading-relaxed max-w-2xl mb-6">
              Thank you for your interest in attending The Living Room Conversation, the panel
              event for the High on Life, Not on Drugs Campaign, hosted by the Development Edge
              for Capacity Building and Health Advancement Foundation in collaboration with the
              National Drug Law Enforcement Agency (NDLEA). This youth-focused conversation will
              bring together young people, professionals, advocates, and key stakeholders to
              discuss addiction, mental health, peer pressure, harmful coping habits, substance
              abuse, and practical ways young people can take control of their lives.
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <EventDetail icon={Calendar} label="Date" value="Sat, 11 Jul 2026" />
              <EventDetail icon={Clock} label="Time" value="1:00 PM" />
              <EventDetail icon={MapPin} label="Location" value="Abuja, Nigeria" />
              <EventDetail icon={Users} label="Venue" value="On your ticket" />
            </div>
          </div>
        </div>

        {/* Form */}
        <div className="rounded-3xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 shadow-xl overflow-hidden">
          <div className="h-1.5" style={{ backgroundColor: BRAND }} />

          <form onSubmit={handleSubmit} className="p-6 sm:p-8 lg:p-10 space-y-8">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Please complete this form to confirm your interest in attending.
            </p>

            {/* Full Name */}
            <div>
              <label className="block mb-2 text-sm font-semibold text-gray-700 dark:text-gray-300">
                Full Name <span className="text-red-500">*</span>
              </label>
              <Input
                className="h-12 rounded-2xl border-2 border-gray-200 dark:border-gray-600"
                placeholder="Your full name"
                value={formData.fullName}
                onChange={(e) => update("fullName", e.target.value)}
              />
              <FieldError message={errors.fullName} />
            </div>

            {/* Email */}
            <div>
              <label className="block mb-2 text-sm font-semibold text-gray-700 dark:text-gray-300">
                Email Address <span className="text-red-500">*</span>
              </label>
              <Input
                type="email"
                className="h-12 rounded-2xl border-2 border-gray-200 dark:border-gray-600"
                placeholder="you@example.com"
                value={formData.email}
                onChange={(e) => update("email", e.target.value)}
              />
              <p className="mt-1.5 text-xs text-gray-400 dark:text-gray-500">
                Please provide an active email address, as your ticket/registration confirmation
                will be sent there.
              </p>
              <FieldError message={errors.email} />
            </div>

            {/* Phone */}
            <div>
              <label className="block mb-2 text-sm font-semibold text-gray-700 dark:text-gray-300">
                Phone Number / WhatsApp Number <span className="text-red-500">*</span>
              </label>
              <Input
                type="tel"
                className="h-12 rounded-2xl border-2 border-gray-200 dark:border-gray-600"
                placeholder="e.g. 08031234567"
                value={formData.phoneNumber}
                onChange={(e) => update("phoneNumber", e.target.value)}
              />
              <FieldError message={errors.phoneNumber} />
            </div>

            {/* Age Range */}
            <div>
              <label className="block mb-3 text-sm font-semibold text-gray-700 dark:text-gray-300">
                Age Range <span className="text-red-500">*</span>
              </label>
              <PillGroup
                options={AGE_RANGES}
                value={formData.ageRange}
                onChange={(v) => update("ageRange", v)}
              />
              <FieldError message={errors.ageRange} />
            </div>

            {/* Gender */}
            <div>
              <label className="block mb-3 text-sm font-semibold text-gray-700 dark:text-gray-300">
                Gender <span className="text-red-500">*</span>
              </label>
              <PillGroup
                options={GENDERS}
                value={formData.gender}
                onChange={(v) => update("gender", v)}
              />
              <FieldError message={errors.gender} />
            </div>

            {/* What best describes you */}
            <div>
              <label className="block mb-3 text-sm font-semibold text-gray-700 dark:text-gray-300">
                What best describes you? <span className="text-red-500">*</span>
              </label>
              <PillGroup
                options={DESCRIPTIONS}
                value={formData.description}
                onChange={(v) => update("description", v)}
                columns
              />
              <FieldError message={errors.description} />
            </div>

            {/* Attending */}
            <div>
              <label className="block mb-3 text-sm font-semibold text-gray-700 dark:text-gray-300">
                Will you be attending the panel event on Saturday, 11th July 2026?{" "}
                <span className="text-red-500">*</span>
              </label>
              <PillGroup
                options={ATTENDING_OPTIONS}
                value={formData.attending}
                onChange={(v) => update("attending", v)}
              />
              <FieldError message={errors.attending} />
            </div>

            {/* How did you hear about this event */}
            <div>
              <label className="block mb-3 text-sm font-semibold text-gray-700 dark:text-gray-300">
                How did you hear about this event? <span className="text-red-500">*</span>
              </label>
              <PillGroup
                options={HEAR_ABOUT_OPTIONS}
                value={formData.hearAbout}
                onChange={(v) => update("hearAbout", v)}
                columns
              />
              <FieldError message={errors.hearAbout} />
            </div>

            {/* Photo/video consent */}
            <div>
              <label className="block mb-3 text-sm font-semibold text-gray-700 dark:text-gray-300">
                Do you consent to photos/videos being taken during the event for documentation
                and publicity? <span className="text-red-500">*</span>
              </label>
              <PillGroup
                options={CONSENT_OPTIONS}
                value={formData.photoConsent}
                onChange={(v) => update("photoConsent", v)}
              />
              <FieldError message={errors.photoConsent} />
            </div>

            {/* Submit */}
            <div className="flex items-center justify-end mt-10 pt-6 border-t border-gray-100 dark:border-gray-700">
              <Button
                type="submit"
                style={{ backgroundColor: BRAND }}
                className="rounded-2xl h-12 border-0 transition-opacity hover:opacity-90 disabled:opacity-60 min-w-[160px]"
                disabled={submitting}
              >
                <span className="inline-flex items-center gap-2 font-bold uppercase">
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <UserPlus className="w-4 h-4" />
                  )}
                  {submitting ? "Submitting..." : "Submit"}
                </span>
              </Button>
            </div>
          </form>
        </div>

        {/* Footer */}
        <div className="mt-8 text-center text-sm text-gray-400 dark:text-gray-500">
          <p>
            © 2026 Development Edge for Capacity Building and Health Advancement Foundation, in
            collaboration with the National Drug Law Enforcement Agency (NDLEA).
          </p>
        </div>
      </div>
    </div>
  );
}