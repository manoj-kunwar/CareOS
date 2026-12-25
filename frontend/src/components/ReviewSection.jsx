import { useCallback, useContext, useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { LuMessageSquareQuote, LuPencil, LuStar, LuTrash2 } from "react-icons/lu";
import { AppContext } from "../context/AppContext";
import { getInitials } from "../utils/display";

const StarDisplay = ({ rating, size = "text-base" }) => (
  <div className="flex gap-0.5" aria-label={`Rated ${rating} out of 5`} role="img">
    {[1, 2, 3, 4, 5].map((star) => (
      <LuStar
        key={star}
        aria-hidden="true"
        className={`${size} ${star <= rating ? "fill-amber-400 text-amber-400" : "fill-transparent text-line-strong"}`}
      />
    ))}
  </div>
);

const StarInput = ({ value, onChange }) => (
  <div className="flex gap-1.5" role="radiogroup" aria-label="Your rating">
    {[1, 2, 3, 4, 5].map((star) => (
      <button
        key={star}
        type="button"
        role="radio"
        aria-checked={value === star}
        aria-label={`Rate ${star} star${star > 1 ? "s" : ""}`}
        onClick={() => onChange(star)}
        className={`rounded-xl p-1.5 transition-transform duration-150 hover:scale-110 focus-visible:outline-offset-2 ${
          star <= value ? "text-amber-400" : "text-line-strong hover:text-amber-300"
        }`}
      >
        <LuStar className={`h-8 w-8 ${star <= value ? "fill-amber-400" : "fill-transparent"}`} aria-hidden="true" />
      </button>
    ))}
  </div>
);

const ReviewCard = ({ review, currentUserId, onEdit, onDelete }) => {
  const isOwner =
    String(review.patientId) === String(currentUserId) ||
    String(review.patientId?._id) === String(currentUserId);

  return (
    <li className="card flex h-full flex-col p-5 sm:p-6">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary-50 text-sm font-bold text-primary-700" aria-hidden="true">
          {getInitials(review.patientName)}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-ink">{review.patientName}</p>
          <p className="text-xs text-muted">{new Date(review.createdAt).toLocaleDateString()}</p>
        </div>
        <StarDisplay rating={review.rating} />
      </div>

      <p className="mt-4 flex-1 whitespace-pre-line break-words text-sm leading-6 text-muted">{review.comment}</p>

      {isOwner && (
        <div className="mt-5 flex gap-2 border-t border-line pt-4">
          <button type="button" onClick={() => onEdit(review)} className="btn-secondary btn-sm">
            <LuPencil className="h-3.5 w-3.5" aria-hidden="true" />
            Edit
          </button>
          <button type="button" onClick={() => onDelete(review._id)} className="btn-danger">
            <LuTrash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Delete
          </button>
        </div>
      )}
    </li>
  );
};

const ReviewForm = ({ doctorId, existingReview, onSuccess, onCancel, onReviewChange }) => {
  const { backendUrl, token, userData } = useContext(AppContext);
  const [rating, setRating] = useState(existingReview?.rating || 0);
  const [comment, setComment] = useState(existingReview?.comment || "");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const trimmed = comment.trim();
    if (rating < 1 || rating > 5) {
      toast.error("Please choose a star rating first.");
      return;
    }
    if (trimmed.length < 3) {
      toast.error("Please write a short comment about your visit.");
      return;
    }

    setSaving(true);
    try {
      const payload = { rating, comment: trimmed };
      const config = { headers: { token } };
      const response = existingReview
        ? await axios.put(`${backendUrl}/api/reviews/${existingReview._id}`, payload, config)
        : await axios.post(
            `${backendUrl}/api/reviews/add`,
            { ...payload, doctorId, patientName: userData?.name },
            config
          );

      if (response.data.success) {
        toast.success(response.data.message || "Review saved");
        onSuccess(response.data.review);
        onReviewChange?.();
      }
    } catch (error) {
      toast.error(error?.response?.data?.message || "Could not save your review. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card border-primary/20 p-6 sm:p-7">
      <h3 className="font-display text-2xl font-medium tracking-tight text-ink">
        {existingReview ? "Edit your review" : "Write a review"}
      </h3>
      <p className="mt-1 text-sm text-muted">Your feedback helps other patients choose with confidence.</p>

      <form onSubmit={handleSubmit} className="mt-5">
        <div className="mb-5">
          <span className="label">Rating</span>
          <StarInput value={rating} onChange={setRating} />
        </div>

        <label htmlFor="review-comment" className="label">
          Comment
        </label>
        <textarea
          id="review-comment"
          rows={4}
          maxLength={1000}
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          placeholder="Tell others about your experience…"
          className="input resize-y"
        />

        <div className="mt-5 flex flex-wrap gap-3">
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? "Saving…" : existingReview ? "Update review" : "Submit review"}
          </button>
          <button type="button" onClick={onCancel} className="btn-secondary">
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
};

const ReviewSection = ({ doctorId, onReviewChange }) => {
  const { backendUrl, token, userData } = useContext(AppContext);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingReview, setEditingReview] = useState(null);

  const fetchReviews = useCallback(async () => {
    try {
      const { data } = await axios.get(`${backendUrl}/api/reviews/${doctorId}`);
      if (data.success) setReviews(data.reviews);
    } catch {
      setReviews([]);
    } finally {
      setLoading(false);
    }
  }, [backendUrl, doctorId]);

  useEffect(() => {
    setLoading(true);
    fetchReviews();
  }, [fetchReviews]);

  const handleSuccess = (saved) => {
    setReviews((previous) => {
      const exists = previous.some((review) => review._id === saved._id);
      return exists
        ? previous.map((review) => (review._id === saved._id ? saved : review))
        : [saved, ...previous];
    });
    setShowForm(false);
    setEditingReview(null);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this review?")) return;
    try {
      const { data } = await axios.delete(`${backendUrl}/api/reviews/${id}`, {
        headers: { token },
      });
      if (data.success) {
        toast.success("Review deleted");
        setReviews((previous) => previous.filter((review) => review._id !== id));
        onReviewChange?.();
      }
    } catch (error) {
      toast.error(error?.response?.data?.message || "Could not delete the review.");
    }
  };

  const avg =
    reviews.length > 0
      ? (reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length).toFixed(1)
      : null;

  const distribution = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: reviews.filter((review) => review.rating === star).length,
  }));

  return (
    <section className="mt-14" aria-labelledby="reviews-heading">
      <div className="card overflow-hidden">
        <div className="flex flex-col gap-6 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-8">
            <div>
              <p className="eyebrow">Feedback</p>
              <h2 id="reviews-heading" className="mt-3 font-display text-3xl font-medium tracking-tight text-ink">
                Patient reviews
              </h2>
            </div>

            <div aria-live="polite" className="flex items-center gap-5 sm:border-l sm:border-line sm:pl-8">
              {avg ? (
                <>
                  <div className="text-center">
                    <span className="block font-display text-5xl font-medium leading-none tracking-tight text-ink">{avg}</span>
                    <span className="mt-1.5 block text-[11px] font-medium uppercase tracking-[0.14em] text-muted">out of 5</span>
                  </div>
                  <div>
                    <StarDisplay rating={Math.round(Number(avg))} size="text-lg" />
                    <p className="mt-1 text-xs text-muted">
                      Based on {reviews.length} review{reviews.length === 1 ? "" : "s"}
                    </p>
                  </div>
                  <div className="hidden flex-col gap-1 sm:flex" aria-hidden="true">
                    {distribution.slice(0, 4).map(({ star, count }) => (
                      <div key={star} className="flex items-center gap-2">
                        <span className="w-5 text-right text-[10px] tabular-nums text-muted">{star}★</span>
                        <span className="h-1.5 w-20 overflow-hidden rounded-full bg-surface-2">
                          <span
                            className="block h-full rounded-full bg-amber-400"
                            style={{ width: `${reviews.length ? (count / reviews.length) * 100 : 0}%` }}
                          />
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <p className="text-sm text-muted">No reviews yet. Be the first to share your experience.</p>
              )}
            </div>
          </div>

          {token ? (
            <button
              type="button"
              onClick={() => {
                setEditingReview(null);
                setShowForm((open) => !open);
              }}
              className="btn-primary self-start sm:self-auto"
            >
              {showForm ? "Close form" : "Write a review"}
            </button>
          ) : (
            <p className="text-sm text-muted">Sign in to leave a review.</p>
          )}
        </div>
      </div>

      {(showForm || editingReview) && (
        <div className="mt-5">
          <ReviewForm
            key={editingReview?._id || "new"}
            doctorId={doctorId}
            existingReview={editingReview}
            onSuccess={handleSuccess}
            onCancel={() => {
              setShowForm(false);
              setEditingReview(null);
            }}
            onReviewChange={onReviewChange}
          />
        </div>
      )}

      {loading ? (
        <div className="mt-5 grid gap-4 md:grid-cols-2" aria-hidden="true">
          <div className="skeleton h-40" />
          <div className="skeleton h-40" />
        </div>
      ) : reviews.length === 0 ? (
        <div className="card-muted mt-5 flex flex-col items-center px-6 py-10 text-center">
          <LuMessageSquareQuote className="h-6 w-6 text-muted" aria-hidden="true" />
          <p className="mt-3 text-sm text-muted">No patient reviews for this doctor yet.</p>
        </div>
      ) : (
        <ul className="mt-5 grid gap-4 md:grid-cols-2">
          {reviews.map((review) => (
            <ReviewCard
              key={review._id}
              review={review}
              currentUserId={userData?._id}
              onDelete={handleDelete}
              onEdit={(item) => {
                setEditingReview(item);
                setShowForm(false);
              }}
            />
          ))}
        </ul>
      )}
    </section>
  );
};

export default ReviewSection;
