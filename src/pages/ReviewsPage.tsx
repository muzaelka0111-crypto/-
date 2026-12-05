import { useState } from 'react';
import { ExternalLink, Star, CheckCircle2 } from 'lucide-react';
import type { ClinicSettings, Language, ReviewItem } from '../types.ts';
import { getTranslation } from '../i18n/translations.ts';
import { ClinicImage } from '../components/ClinicImage.tsx';
import { PageHero } from '../components/PageHero.tsx';
import { EditorialReveal } from '../components/EditorialMotion.tsx';

interface ReviewsPageProps {
  lang: Language;
  reviews: ReviewItem[];
  settings: ClinicSettings;
}

export function ReviewsPage({ lang, reviews, settings }: ReviewsPageProps) {
  const t = getTranslation(lang);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [serviceName, setServiceName] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [consent, setConsent] = useState(false);
  const [sending, setSending] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSending(true);
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patientName: name,
          serviceName,
          rating,
          comment,
          consentGiven: consent,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(data.error || 'Проверьте заполненные поля и согласие.');
      } else {
        setSubmitted(true);
        setName('');
        setServiceName('');
        setComment('');
        setConsent(false);
      }
    } catch {
      setError('Не удалось отправить отзыв.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="bg-[#FAF9F6]">
      <PageHero
        eyebrow={t.nav.reviews}
        title={t.reviewsPage.title}
        subtitle={t.reviewsPage.subtitle}
        action={
          <button
            type="button"
            onClick={() => {
              setShowForm((prev) => !prev);
              setSubmitted(false);
            }}
            className="px-6 py-3.5 rounded-md bg-[#0F1D2E] text-white text-sm font-medium hover:bg-[#192D46] shadow-[0_4px_14px_rgba(15,29,46,0.16)] transition-all cursor-pointer whitespace-nowrap"
          >
            {t.reviewsPage.leaveReview}
          </button>
        }
      />

      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 space-y-14">
        {/* Maps Integration Card */}
        <EditorialReveal>
          <div className="luxury-card rounded-2xl border border-[#E5E0D5] bg-white p-7 sm:p-9 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <h2 className="font-serif text-2xl sm:text-3xl text-[#0F1D2E]">{t.reviewsPage.googleMapsTitle}</h2>
                {avgRating && (
                  <span className="inline-flex items-center gap-1 text-sm font-semibold text-[#8F713D] tabular-nums">
                    <Star className="w-4 h-4 fill-[#B5945B] text-[#B5945B]" />
                    {avgRating} ({reviews.length})
                  </span>
                )}
              </div>
              <p className="text-sm text-[#4B5563] leading-relaxed">{t.reviewsPage.googleMapsDesc}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href={settings.twogis_url || `https://2gis.kg/bishkek/geo/${settings.lng},${settings.lat}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#0F1D2E] text-sm font-medium text-white hover:bg-[#192D46] transition-colors whitespace-nowrap"
              >
                {t.reviewsPage.open2gis}
                <ExternalLink className="w-4 h-4 text-[#DFCEAE]" />
              </a>
              <a
                href={settings.google_maps_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md border border-[#0F1D2E] text-sm font-medium text-[#0F1D2E] hover:bg-[#0F1D2E] hover:text-white transition-colors whitespace-nowrap"
              >
                {t.reviewsPage.openGoogleMaps}
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          </div>
        </EditorialReveal>

        {/* Review Submission Form */}
        {showForm && (
          <div className="rounded-2xl border border-[#B5945B]/50 bg-white p-6 sm:p-8 max-w-2xl shadow-[0_14px_34px_-18px_rgba(15,29,46,0.14)]">
            {submitted ? (
              <div className="flex items-start gap-3 text-sm text-[#0F1D2E]">
                <CheckCircle2 className="w-5 h-5 text-[#8F713D] shrink-0 mt-0.5" />
                <p>{t.reviewsPage.form.success}</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={t.reviewsPage.form.name}
                    className="w-full px-4 py-2.5 text-sm border border-[#E5E0D5] rounded-lg bg-[#FAF9F6] focus:bg-white focus:outline-none focus:border-[#B5945B]"
                  />
                  <input
                    type="text"
                    value={serviceName}
                    onChange={(e) => setServiceName(e.target.value)}
                    placeholder={t.reviewsPage.form.service}
                    className="w-full px-4 py-2.5 text-sm border border-[#E5E0D5] rounded-lg bg-[#FAF9F6] focus:bg-white focus:outline-none focus:border-[#B5945B]"
                  />
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-sm text-[#4B5563]">{t.reviewsPage.form.rating}:</span>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        className="p-1 cursor-pointer"
                        aria-label={`${star} stars`}
                      >
                        <Star
                          className={`w-5 h-5 ${
                            star <= rating ? 'fill-[#B5945B] text-[#B5945B]' : 'text-[#D1D5DB]'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <textarea
                  rows={4}
                  required
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder={t.reviewsPage.form.comment}
                  className="w-full px-4 py-2.5 text-sm border border-[#E5E0D5] rounded-lg bg-[#FAF9F6] focus:bg-white focus:outline-none focus:border-[#B5945B]"
                />

                <label className="flex items-start gap-2.5 text-xs text-[#4B5563] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    className="mt-0.5 accent-[#0F1D2E]"
                  />
                  <span>{t.reviewsPage.form.consent}</span>
                </label>

                {error && <p className="text-xs text-red-600">{error}</p>}

                <button
                  type="submit"
                  disabled={sending}
                  className="px-6 py-2.5 rounded-md bg-[#0F1D2E] text-white text-sm font-medium hover:bg-[#192D46] transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {sending ? '...' : t.reviewsPage.form.submit}
                </button>
              </form>
            )}
          </div>
        )}

        {/* Reviews Grid */}
        {reviews.length === 0 ? (
          <EditorialReveal>
            <div className="luxury-card rounded-2xl border border-[#E5E0D5] bg-white p-12 sm:p-16 text-center max-w-2xl mx-auto space-y-4">
              <h2 className="font-serif text-3xl text-[#0F1D2E]">{t.reviewsPage.emptyTitle}</h2>
              <p className="text-sm sm:text-base text-[#4B5563] leading-[1.7]">{t.reviewsPage.emptyDesc}</p>
            </div>
          </EditorialReveal>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7 lg:gap-8">
            {reviews.map((rev, idx) => (
              <EditorialReveal key={rev.id} delay={Math.min((idx % 3) * 0.06, 0.18)}>
                <article className="h-full luxury-card rounded-2xl border border-[#E5E0D5] bg-white p-7 flex flex-col justify-between space-y-5">
                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between">
                      <div className="flex gap-0.5">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`w-4 h-4 ${
                              s <= rev.rating ? 'fill-[#B5945B] text-[#B5945B]' : 'text-[#E5E7EB]'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-xs text-[#6B7280] tabular-nums">
                        {rev.created_at.slice(0, 10)}
                      </span>
                    </div>

                    {rev.media_type === 'photo' && rev.media_url && (
                      <div className="aspect-[4/3] rounded-xl overflow-hidden bg-[#EFECE6]">
                        <ClinicImage src={rev.media_url} alt={rev.patient_name} className="w-full h-full object-cover" />
                      </div>
                    )}

                    {rev.media_type === 'video' && rev.media_url && (
                      <a
                        href={rev.media_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8F713D] underline"
                      >
                        Видеоотзыв пациента
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}

                    <p className="text-sm text-[#1F2937] leading-[1.7]">{rev.comment}</p>
                  </div>

                  <div className="pt-3.5 border-t border-[#E5E0D5]">
                    <div className="font-medium text-sm text-[#0F1D2E]">{rev.patient_name}</div>
                    {rev.service_name && <div className="text-xs text-[#6B7280] mt-0.5">{rev.service_name}</div>}
                  </div>
                </article>
              </EditorialReveal>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
