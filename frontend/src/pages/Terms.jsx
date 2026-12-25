import { usePageMeta } from "../hooks/usePageMeta";
import LegalLayout from "../components/LegalLayout";

const LAST_UPDATED = "1 December 2026";

const sections = [
  {
    id: "acceptance",
    title: "Acceptance of these terms",
    body: [
      "These terms govern your use of CareOS, a telemedicine demonstration application made up of a patient web app, an admin and doctor panel, and an API. By using the app you agree to these terms and to our privacy policy.",
    ],
  },
  {
    id: "what-careos-is",
    title: "What CareOS is — and is not",
    body: [
      "CareOS helps you find doctors, book appointments and join video consultations. It does not provide medical advice, diagnosis, treatment, prescriptions or emergency care.",
      "Always seek the advice of a qualified health professional for medical questions. If you think you may be experiencing an emergency, contact your local emergency services immediately.",
      "This project is for educational and demonstration purposes. Doctor profiles and appointments may be sample data, and no real clinical relationship is created.",
    ],
  },
  {
    id: "accounts",
    title: "Your account",
    items: [
      "Provide accurate information when creating your account and keep your password private.",
      "You are responsible for activity that happens under your account.",
      "Tell us through the contact page if you believe someone else has accessed your account.",
    ],
  },
  {
    id: "bookings",
    title: "Appointments and cancellations",
    items: [
      "A slot is reserved for you once the booking request succeeds. Other patients cannot book the same slot.",
      "You can cancel an appointment from “My appointments” before it is completed. Cancelling releases the slot for other patients.",
      "A doctor may cancel or mark an appointment as completed from the doctor panel.",
      "Fees shown on doctor profiles are for information only. CareOS does not process payments online.",
    ],
  },
  {
    id: "video",
    title: "Video consultations",
    body: [
      "Video consultations are delivered through a third-party video provider using short-lived room tokens issued by our server. You agree not to record, abuse or attempt to disrupt consultations, and to join from a private place where possible.",
    ],
  },
  {
    id: "content",
    title: "Reviews and messages",
    items: [
      "Reviews should reflect your genuine experience with a doctor. Do not post abusive, misleading or unlawful content.",
      "Administrators may hide or remove reviews that break these rules.",
      "Messages you send through the contact form may be read and answered by the care team.",
    ],
  },
  {
    id: "acceptable-use",
    title: "Acceptable use",
    items: [
      "Do not try to access another person's account, appointments or messages.",
      "Do not probe, disrupt or overload the service, or bypass booking limits.",
      "Do not upload unlawful content or files containing malware.",
    ],
  },
  {
    id: "availability",
    title: "Availability and changes",
    body: [
      "The service is provided “as is” and without warranties. Features may change, break or be removed, and the app may be unavailable from time to time. To the extent permitted by law, CareOS is not liable for any loss arising from your use of the app.",
    ],
  },
  {
    id: "contact",
    title: "Questions",
    body: [
      "If you have questions about these terms, please get in touch through the contact page.",
    ],
  },
];

const Terms = () => {
  usePageMeta({
    title: "Terms & conditions",
    description: "The terms that apply when you use CareOS to find doctors, book appointments and join video consultations.",
    path: "/terms",
  });

  return <LegalLayout title="Terms &amp; conditions" lastUpdated={LAST_UPDATED} sections={sections} />;
};

export default Terms;
