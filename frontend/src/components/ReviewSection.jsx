import { useCallback, useContext, useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { AppContext } from "../context/AppContext";

const StarDisplay = ({ rating, size = "text-base" }) => (
  <div className="flex gap-0.5" aria-label={`Rated ${rating} out of 5`} role="img">
    {[1, 2, 3, 4, 5].map((star) => (
      <span key={star} aria-hidden="true" className={`${size} ${star <= rating ? "text-amber-500" : "text-slate-300"}`}>
        ★
      </span>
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
        className={`text-3xl leading-none transition-transform hover:scale-110 ${
          star <= value ? "text-amber-500" : "text-slate-300"
        }`}
      >
        ★
      </button>
    ))}
  </div>
);

const ReviewCard = ({ review, currentUserId, onEdit, onDelete }) => {
  const isOwner =
    String(review.patientId) === String(currentUserId) ||
    String(review.patientId?._id) === String(currentUserId);

  return (
    <li className="card p-5">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-primary-50 font-bold text-primary" aria-hidden="true">
          {review.patientName?.[0]?.toUpperCase() || "P"}
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-ink">{review.patientName}</p>
          <p className="text-xs text-muted">{new Date(review.createdAt).toLocaleDateString()}</p>
        </div>
      </div>

      <div className="mt-3">
        <StarDisplay rating={review.rating} />
      </div>

      <p className="mt-3 whitespace-pre-line break-words text-sm leading-6 text-muted">{review.comment}</p>

      {isOwner && (
        <div className="mt-4 flex gap-2">
          <button type="button" onClick={() => onEdit(review)} className="btn-secondary px-4 py-2 text-xs">
            Edit
          </button>
          <button
            type="button"
            onClick={() => onDelete(review._id)}
            className="inline-flex items-center justify-center rounded-full border border-red-200 bg-white px-4 py-2 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50"
          >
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
    <div className="card mb-6 p-6">
      <h3 className="text-lg font-semibold text-ink">{existingReview ? "Edit your review" : "Write a review"}</h3>
      <p className="mt-1 text-sm text-muted">Your feedback helps other patients choose with confidence.</p>

      <form onSubmit={handleSubmit} className="mt-5">
        <div className="mb-4">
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

        <div className="mt-4 flex gap-3">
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

  return (
    <section className="mt-12" aria-labelledby="reviews-heading">
      <div className="card flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 id="reviews-heading" className="text-xl font-bold text-ink">
            Patient reviews
          </h2>
          <div aria-live="polite" className="mt-2 flex items-center gap-3">
            {avg ? (
              <>
                <span className="text-3xl font-bold text-ink">{avg}</span>
                <div>
                  <StarDisplay rating={Math.round(Number(avg))} />
                  <p className="mt-0.5 text-xs text-muted">
                    Based on {reviews.length} review{reviews.length === 1 ? "" : "s"}
                  </p>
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

      {showForm && (
        <div className="mt-4">
          <ReviewForm
            doctorId={doctorId}
            onSuccess={handleSuccess}
            onCancel={() => setShowForm(false)}
            onReviewChange={onReviewChange}
          />
        </div>
      )}

      {editingReview && (
        <div className="mt-4">
          <ReviewForm
            doctorId={doctorId}
            existingReview={editingReview}
            onSuccess={handleSuccess}
            onCancel={() => setEditingReview(null)}
            onReviewChange={onReviewChange}
          />
        </div>
      )}

      {loading ? (
        <div className="mt-4 grid gap-4 md:grid-cols-2" aria-hidden="true">
          <div className="h-36 animate-pulse rounded-2xl border border-line bg-white" />
          <div className="h-36 animate-pulse rounded-2xl border border-line bg-white" />
        </div>
      ) : reviews.length === 0 ? (
        <p className="mt-6 text-sm text-muted">No patient reviews for this doctor yet.</p>
      ) : (
        <ul className="mt-4 grid gap-4 md:grid-cols-2">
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
