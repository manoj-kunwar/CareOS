const toneClass = {
  upcoming: "badge-primary",
  completed: "badge-success",
  cancelled: "badge-danger",
};

const dotClass = {
  upcoming: "bg-primary",
  completed: "bg-success",
  cancelled: "bg-danger",
};

/** Appointment status pill shared by My appointments and doctor cards. */
const StatusBadge = ({ appointment }) => {
  let status = "upcoming";
  let label = "Upcoming";
  if (appointment?.cancelled) {
    status = "cancelled";
    label = "Cancelled";
  } else if (appointment?.isCompleted) {
    status = "completed";
    label = "Completed";
  }

  return (
    <span className={`badge ${toneClass[status]}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${dotClass[status]}`} aria-hidden="true" />
      {label}
    </span>
  );
};

export default StatusBadge;
