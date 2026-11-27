import { useState } from "react";
import { Star } from "lucide-react";
import PropTypes from "prop-types";
import { Button } from "@/components/ui/button";
import { useProductStore } from "@/store/Store";

function ProductReviewForm({ productId, productName, orderId, review }) {
  const submitProductReview = useProductStore(
    (state) => state.submitProductReview
  );
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (review) {
    const status = !review.isApproved
      ? "Review awaiting approval"
      : review.isPublished
        ? "Review published"
        : "Review hidden by admin";
    return <p className="mt-2 text-xs text-gray-600">{status}</p>;
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    await submitProductReview({ productId, orderId, rating, title, comment });
    setSubmitting(false);
  };

  return (
    <form onSubmit={handleSubmit} className="mt-3 space-y-2 border-t pt-3">
      <p className="text-sm font-medium">Review {productName}</p>
      <div className="flex items-center gap-1" aria-label={`${rating} out of 5 stars`}>
        {[1, 2, 3, 4, 5].map((value) => (
          <button
            key={value}
            type="button"
            aria-label={`${value} star${value === 1 ? "" : "s"}`}
            aria-pressed={rating === value}
            onClick={() => setRating(value)}
          >
            <Star
              size={20}
              className={value <= rating ? "fill-yellow-400 text-yellow-500" : "text-gray-300"}
            />
          </button>
        ))}
      </div>
      <input
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        maxLength={100}
        placeholder="Review title (optional)"
        className="w-full rounded border px-3 py-2 text-sm"
      />
      <textarea
        value={comment}
        onChange={(event) => setComment(event.target.value)}
        maxLength={2000}
        required
        rows={3}
        placeholder="Share your experience"
        className="w-full resize-y rounded border px-3 py-2 text-sm"
      />
      <Button type="submit" size="sm" disabled={submitting || comment.trim().length < 2}>
        {submitting ? "Submitting..." : "Submit review"}
      </Button>
    </form>
  );
}

ProductReviewForm.propTypes = {
  productId: PropTypes.string.isRequired,
  productName: PropTypes.string.isRequired,
  orderId: PropTypes.string.isRequired,
  review: PropTypes.shape({
    isApproved: PropTypes.bool,
    isPublished: PropTypes.bool,
  }),
};

export default ProductReviewForm;
