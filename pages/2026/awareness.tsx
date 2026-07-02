"use client";

import React, { FormEvent, useState } from "react";
import { Input, Button } from "@roketid/windmill-react-ui";
import {
  UserPlus,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Calendar,
  MapPin,
  Clock,
  Shirt,
  ArrowLeft,
  Footprints,
} from "lucide-react";
import toast from "react-hot-toast";

import api from "../../lib/api";

// ─── Brand color ────────────────────────────────────────────────────────────
const BRAND = "#8892E7";

// ─── Types ────────────────────────────────────────────────────────────────────

type FormData = {
  fullName: string;
  phoneNumber: string;
  email: string;
  ageRange: string;
  registeringAs: string;
  groupName: string;
  attending: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  medicalConditions: string;
  tshirtSize: string;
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

const REGISTERING_AS_OPTIONS = [
  "An Individual",
  "Part of a school",
  "Part of an organisation/group",
  "Volunteer",
  "Other",
];

const GROUP_NAME_TRIGGERS = ["Part of a school", "Part of an organisation/group"];

const ATTENDING_OPTIONS = ["Yes", "Maybe"];

const TSHIRT_SIZES = ["XS", "S", "M", "L", "XL", "XXL", "XXXL", "Other"];

const EMPTY_FORM: FormData = {
  fullName: "",
  phoneNumber: "",
  email: "",
  ageRange: "",
  registeringAs: "",
  groupName: "",
  attending: "",
  emergencyContactName: "",
  emergencyContactPhone: "",
  medicalConditions: "",
  tshirtSize: "",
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

export default function AwarenessWalkRegistrationPage() {
  const [formData, setFormData] = useState<FormData>(EMPTY_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const needsGroupName = GROUP_NAME_TRIGGERS.includes(formData.registeringAs);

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
    if (formData.phoneNumber.trim().length < 8)
      newErrors.phoneNumber = "Please enter a valid phone/WhatsApp number.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email))
      newErrors.email = "Please enter a valid email address.";
    if (!formData.ageRange) newErrors.ageRange = "Please select your age range.";
    if (!formData.registeringAs) newErrors.registeringAs = "Please select how you're registering.";
    if (needsGroupName && !formData.groupName.trim())
      newErrors.groupName = "Please state the name of your school, organisation, or group.";
    if (!formData.attending) newErrors.attending = "Please let us know if you'll be attending.";
    if (!formData.emergencyContactName.trim())
      newErrors.emergencyContactName = "Emergency contact name is required.";
    if (formData.emergencyContactPhone.trim().length < 8)
      newErrors.emergencyContactPhone = "Please enter a valid emergency contact phone number.";
    if (!formData.medicalConditions.trim())
      newErrors.medicalConditions = 'Please enter any medical conditions, or "None" if not applicable.';
    if (!formData.tshirtSize) newErrors.tshirtSize = "Please select a T-shirt size.";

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
        phoneNumber: formData.phoneNumber.trim(),
        email: formData.email.trim(),
        ageRange: formData.ageRange,
        registeringAs: formData.registeringAs,
        groupName: needsGroupName ? formData.groupName.trim() : "",
        attending: formData.attending,
        emergencyContactName: formData.emergencyContactName.trim(),
        emergencyContactPhone: formData.emergencyContactPhone.trim(),
        medicalConditions: formData.medicalConditions.trim(),
        tshirtSize: formData.tshirtSize,
      };

      const { data } = await api.post<ApiSuccess<RegistrationResponse>>(
        "/events/awareness-walk/register",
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
            Thank you for registering for the High on Life, Not on Drugs Awareness Walk. Your
            walk ticket/confirmation will be emailed to you once registration goes live.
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
              <Footprints className="w-8 h-8 text-white" />
            </div>
            <div className="text-left">
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white tracking-tight">
                High on Life, Not on Drugs
              </h1>
              <p className="text-sm font-medium" style={{ color: BRAND }}>
                Awareness Walk — Registration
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
              Please fill this form to register for the High on Life, Not on Drugs Awareness
              Walk, hosted by DevEdge CBHA Foundation in collaboration with NDLEA. Kindly
              provide your correct email address, as your walk ticket/confirmation will be sent
              to you once registration goes live.
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <EventDetail icon={Calendar} label="Date" value="Sat, 18 Jul 2026" />
              <EventDetail icon={Clock} label="Time" value="9:00 AM" />
              <EventDetail icon={MapPin} label="Location" value="TBC" />
              <EventDetail icon={Shirt} label="Dress Code" value="Walking shoes / T-shirt" />
            </div>
          </div>
        </div>

        {/* Form */}
        <div className="rounded-3xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700 shadow-xl overflow-hidden">
          <div className="h-1.5" style={{ backgroundColor: BRAND }} />

          <form onSubmit={handleSubmit} className="p-6 sm:p-8 lg:p-10 space-y-8">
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
                Please provide an active email address, as your walk confirmation/ticket will be
                sent there.
              </p>
              <FieldError message={errors.email} />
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

            {/* Registering as */}
            <div>
              <label className="block mb-3 text-sm font-semibold text-gray-700 dark:text-gray-300">
                Are you registering as: <span className="text-red-500">*</span>
              </label>
              <PillGroup
                options={REGISTERING_AS_OPTIONS}
                value={formData.registeringAs}
                onChange={(v) => update("registeringAs", v)}
                columns
              />
              <FieldError message={errors.registeringAs} />
            </div>

            {/* Group name — only relevant for school/org/group */}
            {needsGroupName && (
              <div>
                <label className="block mb-2 text-sm font-semibold text-gray-700 dark:text-gray-300">
                  If you are attending with a school, organisation or group, please state the name{" "}
                  <span className="text-red-500">*</span>
                </label>
                <Input
                  className="h-12 rounded-2xl border-2 border-gray-200 dark:border-gray-600"
                  placeholder="Name of your school, organisation, or group"
                  value={formData.groupName}
                  onChange={(e) => update("groupName", e.target.value)}
                />
                <FieldError message={errors.groupName} />
              </div>
            )}

            {/* Attending */}
            <div>
              <label className="block mb-3 text-sm font-semibold text-gray-700 dark:text-gray-300">
                Will you be attending the Awareness Walk on Saturday 18th July, 2026?{" "}
                <span className="text-red-500">*</span>
              </label>
              <PillGroup
                options={ATTENDING_OPTIONS}
                value={formData.attending}
                onChange={(v) => update("attending", v)}
              />
              <FieldError message={errors.attending} />
            </div>

            {/* Emergency contact */}
            <div className="p-5 rounded-2xl border border-gray-100 dark:border-gray-700 space-y-6">
              <h4 className="text-sm font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                Emergency Contact
              </h4>

              <div>
                <label className="block mb-2 text-sm font-semibold text-gray-700 dark:text-gray-300">
                  Emergency Contact Name <span className="text-red-500">*</span>
                </label>
                <Input
                  className="h-12 rounded-2xl border-2 border-gray-200 dark:border-gray-600"
                  placeholder="Full name"
                  value={formData.emergencyContactName}
                  onChange={(e) => update("emergencyContactName", e.target.value)}
                />
                <FieldError message={errors.emergencyContactName} />
              </div>

              <div>
                <label className="block mb-2 text-sm font-semibold text-gray-700 dark:text-gray-300">
                  Emergency Contact Phone Number <span className="text-red-500">*</span>
                </label>
                <Input
                  type="tel"
                  className="h-12 rounded-2xl border-2 border-gray-200 dark:border-gray-600"
                  placeholder="e.g. 08031234567"
                  value={formData.emergencyContactPhone}
                  onChange={(e) => update("emergencyContactPhone", e.target.value)}
                />
                <FieldError message={errors.emergencyContactPhone} />
              </div>
            </div>

            {/* Medical conditions */}
            <div>
              <label className="block mb-2 text-sm font-semibold text-gray-700 dark:text-gray-300">
                Are there any Medical Conditions that we should be aware of in the case of an
                emergency <span className="text-red-500">*</span>
              </label>
              <textarea
                className="w-full rounded-2xl border-2 border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 px-4 py-3 text-sm focus:outline-none min-h-[96px]"
                style={{ borderColor: undefined }}
                placeholder='E.g. asthma, allergies, or "None"'
                value={formData.medicalConditions}
                onChange={(e) => update("medicalConditions", e.target.value)}
              />
              <FieldError message={errors.medicalConditions} />
            </div>

            {/* T-Shirt size */}
            <div>
              <label className="block mb-3 text-sm font-semibold text-gray-700 dark:text-gray-300">
                T-Shirt Size <span className="text-red-500">*</span>
              </label>
              <PillGroup
                options={TSHIRT_SIZES}
                value={formData.tshirtSize}
                onChange={(v) => update("tshirtSize", v)}
              />
              <FieldError message={errors.tshirtSize} />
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