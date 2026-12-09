import { useState } from 'react'
import './ReviewComposer.css'

const STAR_LABELS = {
  1: 'Rất tệ',
  2: 'Chưa hài lòng',
  3: 'Bình thường',
  4: 'Hài lòng',
  5: 'Tuyệt vời',
}

export default function ReviewComposer({
  initialRating = 5,
  initialComment = '',
  submitLabel = 'Gửi đánh giá',
  title = '',
  onSubmit,
  onCancel,
}) {
  const [rating, setRating] = useState(Number(initialRating) || 5)
  const [comment, setComment] = useState(initialComment || '')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await onSubmit({ rating, comment: comment.trim() })
    } catch (err) {
      setError(err.message || 'Không thể gửi đánh giá.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form className="review-composer" onSubmit={handleSubmit}>
      {title && <p className="review-composer-title">{title}</p>}
      <div className="star-row" role="radiogroup" aria-label="Chọn số sao">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            className={star <= rating ? 'star-btn is-on' : 'star-btn'}
            aria-label={`${star} sao`}
            aria-checked={rating === star}
            role="radio"
            onClick={() => setRating(star)}
          >
            ★
          </button>
        ))}
        <span className="star-text">
          {rating}/5 · {STAR_LABELS[rating]}
        </span>
      </div>

      <textarea
        className="review-textarea"
        rows="3"
        maxLength={800}
        placeholder="Chia sẻ trải nghiệm của bạn về phòng, không gian, tiện nghi và dịch vụ..."
        value={comment}
        onChange={(e) => setComment(e.target.value)}
      />

      {error && <p className="form-error">{error}</p>}

      <div className="item-actions">
        <button type="submit" className="btn btn-dark btn-sm" disabled={submitting}>
          {submitting ? 'Đang gửi...' : submitLabel}
        </button>
        {onCancel && (
          <button type="button" className="btn btn-line btn-sm" onClick={onCancel} disabled={submitting}>
            Hủy
          </button>
        )}
      </div>
    </form>
  )
}
