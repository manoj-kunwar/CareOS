import { usePageMeta } from "../hooks/usePageMeta";

const LAST_UPDATED = "1 December 2026";

const sections = [
  {
    id: "overview",
    title: "Overview",
    body: [
      "CareOS is a telemedicine demonstration application. This policy explains, in plain language, what information the app stores when you create an account, book an appointment or send a message, and how that information is used.",
      "By using CareOS you agree to the practices described on this page. If you do not agree, please do not create an account or submit information through the app.",
    ],
  },
  {
    id: "collect",
    title: "Information we collect",
    items: [
      "Account details: your name, email address and a hashed password.",
      "Profile details you add: phone number, date of birth, gender, address and an optional profile photo.",
      "Appointment details: the doctor you booked, the date and time slot, the consultation fee, and whether the appointment is completed or cancelled.",
      "Video consultation data: room tokens are issued by the server for each appointment, and a call log records the start time, end time and duration.",
      "Reviews you submit about a doctor, including your first name and the review text.",
      "Messages you send through the contact form, including your name, email, subject and message content.",
    ],
  },
  {
    id: "use",
    title: "How we use it",
    items: [
      "To create and sign in to your account, and to keep you signed in with a token stored in your browser.",
      "To show available time slots, prevent double bookings and display your upcoming and past appointments.",
      "To let you join a video consultation and to record its duration for your call history.",
      "To display doctor profiles, ratings and patient reviews.",
      "To let the care team read and reply to messages you send.",
    ],
  },
  {
    id: "storage",
    title: "Where your data is stored and how it is protected",
    body: [
      "Account and appointment data is stored in a MongoDB database. Profile and doctor images are stored with Cloudinary. Video calls are powered by ZEGO Cloud, which receives a short-lived room token signed by our server; the signing secret never leaves the server.",
      "Passwords are hashed with bcrypt before being stored. Requests to protected endpoints require a signed token, and access is limited to the account or role that owns the data.",
      "Traffic between your browser and the app is encrypted in transit (HTTPS). No system is completely secure, so please use a unique password and avoid sharing sensitive medical information in free-text fields.",
    ],
  },
  {
    id: "sharing",
    title: "Sharing and third parties",
    body: [
      "We do not sell your information. Data is shared only with the service providers needed to run CareOS (database hosting, image hosting and video calling) and with the doctor you book for an appointment or the care team handling your messages.",
    ],
  },
  {
    id: "retention",
    title: "Retention and deleting your data",
    body: [
      "Your information is kept for as long as your account exists. You can delete individual messages and reviews from within the app. To request deletion of your account and appointment history, contact the team through the contact page.",
    ],
  },
  {
    id: "rights",
    title: "Your choices",
    items: [
      "Update your profile details at any time from your profile page.",
      "Delete messages and reviews you have posted.",
      "Sign out to remove the saved token from your browser.",
      "Contact us to ask what data is stored about you or to request its removal.",
    ],
  },
  {
    id: "children",
    title: "Children and medical emergencies",
    body: [
      "CareOS is intended for use by adults or with the involvement of a parent or guardian. It does not provide emergency care. If you think you may be experiencing a medical emergency, contact your local emergency services immediately.",
    ],
  },
];

const PrivacyPolicy = () => {
  usePageMeta({
    title: "Privacy policy",
    description: "How CareOS collects, uses and protects your information in this telemedicine application.",
    path: "/privacy-policy",
  });

  return (
    <div className="bg-surface py-10 sm:py-14">
      <div className="container-page max-w-3xl">
        <header>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Legal</p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-ink sm:text-4xl">Privacy policy</h1>
          <p className="mt-2 text-sm text-muted">Last updated: {LAST_UPDATED}</p>
        </header>

        <div className="card mt-8 p-6 sm:p-8">
          <nav aria-label="On this page" className="mb-8 rounded-xl border border-line bg-surface p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">On this page</p>
            <ol className="mt-2 grid gap-1 text-sm sm:grid-cols-2">
              {sections.map((section, index) => (
                <li key={section.id}>
                  <a href={`#${section.id}`} className="text-primary hover:text-primary-700">
                    {index + 1}. {section.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <div className="flex flex-col gap-8">
            {sections.map((section, index) => (
              <section key={section.id} id={section.id} aria-labelledby={`${section.id}-heading`} className="scroll-mt-28">
                <h2 id={`${section.id}-heading`} className="text-xl font-semibold text-ink">
                  {index + 1}. {section.title}
                </h2>
                {section.body?.map((paragraph) => (
                  <p key={paragraph} className="mt-3 text-sm leading-7 text-muted">{paragraph}</p>
                ))}
                {section.items && (
                  <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-7 text-muted">
                    {section.items.map((item) => <li key={item}>{item}</li>)}
                  </ul>
                )}
              </section>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PrivacyPolicy;
