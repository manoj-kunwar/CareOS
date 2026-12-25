import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { AdminContext } from "../../context/AdminContext";
import { apiError } from "../../context/api";

const Stars = ({ value }) => (
  <span className="text-xs text-amber-500" aria-label={`Rated ${value} out of 5`} role="img">
    {"★".repeat(Math.max(0, Math.min(5, value)))}
    <span className="text-slate-300">{"★".repeat(5 - Math.max(0, Math.min(5, value)))}</span>
  </span>
);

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
            review._id === reviewId ? { ...review, isVisible: data.review?.isVisible ?? !review.isVisible } : review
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

  return (
    <div className="mx-auto max-w-5xl">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-ink">Reviews</h1>
        <p className="mt-1 text-sm text-muted">Hide or remove patient reviews that break the community rules.</p>
      </header>

      <dl className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: "Total reviews", value: stats.total },
          { label: "Visible", value: stats.visible },
          { label: "Hidden", value: stats.hidden },
          { label: "Average rating", value: stats.avg },
        ].map((item) => (
          <div key={item.label} className="card p-4">
            <dt className="text-xs font-medium text-muted">{item.label}</dt>
            <dd className="mt-1 text-2xl font-bold text-ink">{item.value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex-1">
          <label htmlFor="review-search" className="sr-only">Search reviews</label>
          <input
            id="review-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by patient name or comment…"
            className="input"
          />
        </div>
        <div className="flex gap-2" role="group" aria-label="Filter reviews">
          {["all", "visible", "hidden"].map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setFilter(item)}
              aria-pressed={filter === item}
              className={`rounded-full px-4 py-2 text-sm font-semibold capitalize transition-colors ${
                filter === item
                  ? "bg-primary text-white"
                  : "border border-line bg-white text-muted hover:border-primary hover:text-primary"
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="mt-6 flex flex-col gap-3" aria-hidden="true">
          {[1, 2, 3].map((item) => (
            <div key={item} className="h-24 animate-pulse rounded-2xl border border-line bg-white" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="card mt-6 px-6 py-16 text-center">
          <p className="text-base font-semibold text-ink">No reviews found</p>
          <p className="mt-1 text-sm text-muted">
            {reviews.length === 0 ? "Patient reviews will appear here once they are submitted." : "Try a different search or filter."}
          </p>
        </div>
      ) : (
        <ul className="mt-6 flex flex-col gap-3">
          {filtered.map((review) => (
            <li key={review._id} className={`card p-5 ${review.isVisible ? "" : "bg-surface"}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-50 text-xs font-bold text-primary" aria-hidden="true">
                    {review.patientName?.[0]?.toUpperCase() || "P"}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">{review.patientName}</p>
                    <div className="mt-0.5 flex items-center gap-2">
                      <Stars value={review.rating} />
                      <span className="text-xs text-muted">{new Date(review.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>
                <span
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                    review.isVisible ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {review.isVisible ? "Visible" : "Hidden"}
                </span>
              </div>

              <p className="mt-3 whitespace-pre-line break-words text-sm leading-6 text-muted">{review.comment}</p>

              <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
                <button
                  type="button"
                  onClick={() => toggleReview(review._id)}
                  disabled={busyId === review._id}
                  className="btn-secondary px-4 py-2 text-xs"
                >
                  {review.isVisible ? "Hide review" : "Show review"}
                </button>
                <button
                  type="button"
                  onClick={() => deleteReview(review._id)}
                  disabled={busyId === review._id}
                  className="inline-flex items-center justify-center rounded-full border border-red-200 bg-white px-4 py-2 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50 disabled:opacity-60"
                >
                  Delete permanently
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default Reviews;
