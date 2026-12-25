import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { AdminContext } from "../../context/AdminContext";
import { apiError } from "../../context/api";
import Avatar from "../../components/Avatar";
import Icon from "../../components/Icon";

const FILTERS = [
  { key: "all", label: "All" },
  { key: "visible", label: "Visible" },
  { key: "hidden", label: "Hidden" },
];

const Stars = ({ value }) => {
  const rating = Math.max(0, Math.min(5, Number(value) || 0));
  return (
    <span className="inline-flex items-center gap-0.5" role="img" aria-label={`Rated ${rating} out of 5`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Icon
          key={star}
          name="star"
          className={`h-3.5 w-3.5 ${star <= rating ? "fill-amber-400 text-amber-500" : "text-line-strong"}`}
        />
      ))}
    </span>
  );
};

const Reviews = () => {
  const { aToken, backendUrl } = useContext(AdminContext);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [busyId, setBusyId] = useState("");

  const fetchReviews = useCallback(async () => {
    try {
      const { data } = await axios.get(`${backendUrl}/api/reviews/admin/all`, {
        headers: { atoken: aToken },
      });
      if (data.success) setReviews(data.reviews || []);
      else toast.error(data.message || "Could not load reviews.");
    } catch (error) {
      toast.error(apiError(error, "Could not load reviews."));
    } finally {
      setLoading(false);
    }
  }, [aToken, backendUrl]);

  useEffect(() => {
    if (aToken) fetchReviews();
  }, [aToken, fetchReviews]);

  const toggleReview = async (reviewId) => {
    setBusyId(reviewId);
    try {
      const { data } = await axios.post(
        `${backendUrl}/api/reviews/admin/toggle`,
        { reviewId },
        { headers: { atoken: aToken } }
      );
      if (data.success) {
        toast.success(data.message || "Review updated");
        setReviews((previous) =>
          previous.map((review) =>
            review._id === reviewId
              ? { ...review, isVisible: data.review?.isVisible ?? !review.isVisible }
              : review
          )
        );
      } else {
        toast.error(data.message || "Could not update the review.");
      }
    } catch (error) {
      toast.error(apiError(error, "Could not update the review."));
    } finally {
      setBusyId("");
    }
  };

  const deleteReview = async (reviewId) => {
    if (!window.confirm("Permanently delete this review? This cannot be undone.")) return;
    setBusyId(reviewId);
    try {
      const { data } = await axios.delete(`${backendUrl}/api/reviews/admin/${reviewId}`, {
        headers: { atoken: aToken },
      });
      if (data.success) {
        toast.success("Review deleted");
        setReviews((previous) => previous.filter((review) => review._id !== reviewId));
      } else {
        toast.error(data.message || "Could not delete the review.");
      }
    } catch (error) {
      toast.error(apiError(error, "Could not delete the review."));
    } finally {
      setBusyId("");
    }
  };

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return reviews.filter((review) => {
      const matches =
        !query ||
        review.patientName?.toLowerCase().includes(query) ||
        review.comment?.toLowerCase().includes(query);
      const status =
        filter === "all" ||
        (filter === "visible" && review.isVisible) ||
        (filter === "hidden" && !review.isVisible);
      return matches && status;
    });
  }, [reviews, search, filter]);

  const stats = useMemo(
    () => ({
      total: reviews.length,
      visible: reviews.filter((review) => review.isVisible).length,
      hidden: reviews.filter((review) => !review.isVisible).length,
      avg: reviews.length
        ? (reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length).toFixed(1)
        : "—",
    }),
    [reviews]
  );

  const summaryCards = [
    { label: "Total reviews", value: stats.total, icon: "message-square", tile: "border-primary-100 bg-primary-50 text-primary-700" },
    { label: "Visible", value: stats.visible, icon: "eye", tile: "border-success-line bg-success-soft text-success" },
    { label: "Hidden", value: stats.hidden, icon: "eye-off", tile: "border-line bg-surface-2 text-muted" },
    { label: "Average rating", value: stats.avg, icon: "star", tile: "border-warn-line bg-warn-soft text-warn" },
  ];

  const hasFilters = Boolean(search.trim() || filter !== "all");

  return (
    <div className="mx-auto max-w-6xl">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Community</p>
          <h1 className="mt-3 font-display text-3xl font-medium tracking-tight text-ink sm:text-4xl">Reviews</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
            Hide or remove patient reviews that break the community rules. Hidden reviews stay on record but disappear from public profiles.
          </p>
        </div>
        <span className="badge badge-neutral !px-3.5 !py-1.5 !text-xs tabular-nums">
          {filtered.length} of {reviews.length}
        </span>
      </header>

      <dl className="mt-7 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {summaryCards.map((item) => (
          <div key={item.label} className="card min-w-0 p-4 sm:p-5">
            <div className="flex items-start justify-between gap-2">
              <dt className="pt-1 text-[11px] font-semibold leading-4 tracking-wide text-muted sm:text-xs">
                {item.label}
              </dt>
              <span
                className={`hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl border sm:flex ${item.tile}`}
                aria-hidden="true"
              >
                <Icon name={item.icon} className="h-[18px] w-[18px]" />
              </span>
            </div>
            <dd className="mt-2 font-display text-[1.75rem] font-medium leading-none tracking-tight text-ink tabular-nums sm:text-4xl">
              {item.value}
            </dd>
          </div>
        ))}
      </dl>

      <div className="card mt-6 flex flex-col gap-4 p-4 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative min-w-0 flex-1 lg:max-w-md">
            <label htmlFor="review-search" className="sr-only">Search reviews</label>
            <Icon
              name="search"
              className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-muted"
            />
            <input
              id="review-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by patient name or comment…"
              className="input pl-11"
            />
          </div>

          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter reviews">
            {FILTERS.map((item) => {
              const count = item.key === "all" ? stats.total : stats[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setFilter(item.key)}
                  aria-pressed={filter === item.key}
                  className={`chip ${filter === item.key ? "chip-active" : ""}`}
                >
                  {item.label}
                  <span
                    aria-hidden="true"
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none tabular-nums ${
                      filter === item.key ? "bg-on-primary/15 text-on-primary" : "bg-surface-2 text-muted"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {hasFilters && !loading && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-xs text-muted">
            <span>
              Showing <span className="font-semibold text-ink">{filtered.length}</span> of {reviews.length} reviews
            </span>
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setFilter("all");
              }}
              className="link text-xs"
            >
              Clear filters
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <div className="mt-5 flex flex-col gap-4" role="status" aria-live="polite">
          {[1, 2, 3].map((item) => (
            <div key={item} className="skeleton h-40" aria-hidden="true" />
          ))}
          <span className="sr-only">Loading reviews…</span>
        </div>
      ) : filtered.length === 0 ? (
        <div className="card mt-5 flex flex-col items-center px-6 py-16 text-center">
          <span className="icon-tile h-12 w-12" aria-hidden="true">
            <Icon name="star" className="h-5 w-5" />
          </span>
          <p className="mt-4 text-base font-semibold text-ink">No reviews found</p>
          <p className="mt-1 max-w-sm text-sm leading-6 text-muted">
            {reviews.length === 0
              ? "Patient reviews will appear here once they are submitted."
              : "Try a different search or filter."}
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setFilter("all");
              }}
              className="btn-secondary mt-5"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <ul className="mt-5 flex flex-col gap-4">
          {filtered.map((review) => {
            const busy = busyId === review._id;
            return (
              <li key={review._id} className="card overflow-hidden p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3.5">
                    <Avatar
                      src={review.patientImage}
                      name={review.patientName}
                      fallback="P"
                      className="h-11 w-11 rounded-2xl"
                      textClass="text-sm"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold tracking-tight text-ink">
                        {review.patientName}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <Stars value={review.rating} />
                        <span className="text-[11px] font-semibold tabular-nums text-muted">
                          {review.rating}/5
                        </span>
                        <span className="text-line-strong" aria-hidden="true">·</span>
                        <span className="text-xs text-muted">
                          {new Date(review.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>

                  <span className={`badge ${review.isVisible ? "badge-success" : "badge-neutral"}`}>
                    <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
                    {review.isVisible ? "Visible" : "Hidden"}
                  </span>
                </div>

                <blockquote className="mt-4 rounded-2xl border border-line bg-surface-2/60 px-4 py-3.5 text-sm leading-6 text-ink">
                  <p className="whitespace-pre-line break-words">{review.comment}</p>
                </blockquote>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                  <p className="text-[11px] leading-5 text-muted">
                    {review.isVisible
                      ? "Visible on the doctor's public profile."
                      : "Hidden from patients — restore it any time."}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => toggleReview(review._id)}
                      disabled={busy}
                      className="btn-secondary btn-sm"
                    >
                      <Icon name={review.isVisible ? "eye-off" : "eye"} className="h-3.5 w-3.5" />
                      {review.isVisible ? "Hide review" : "Show review"}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteReview(review._id)}
                      disabled={busy}
                      className="btn-danger"
                    >
                      <Icon name="trash" className="h-3.5 w-3.5" />
                      Delete permanently
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default Reviews;
