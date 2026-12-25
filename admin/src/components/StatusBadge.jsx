const tones = {
  upcoming: "badge-primary",
  completed: "badge-success",
  cancelled: "badge-danger",
};

/** Appointment status pill. Text is always the visible label: Upcoming, Completed or Cancelled. */
const StatusBadge = ({ item, className = "" }) => {
  const state = item?.cancelled ? "cancelled" : item?.isCompleted ? "completed" : "upcoming";
  const label = state.charAt(0).toUpperCase() + state.slice(1);

  return (
    <span className={`badge ${tones[state]} ${className}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {label}
    </span>
  );
};

export default StatusBadge;
