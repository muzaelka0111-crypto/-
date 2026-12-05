import { ArrowRight } from 'lucide-react';
import type { DoctorItem, Language } from '../types.ts';
import { getTranslation } from '../i18n/translations.ts';
import { getDoctorFields } from '../utils/locale.ts';
import { ClinicImage } from '../components/ClinicImage.tsx';
import { PageHero } from '../components/PageHero.tsx';
import { ClinicalScopeSection } from '../components/ClinicalScopeSection.tsx';
import { EditorialReveal, HairlineRule } from '../components/EditorialMotion.tsx';

interface DoctorsPageProps {
  lang: Language;
  doctors: DoctorItem[];
  onNavigate: (path: string) => void;
}

export function DoctorsPage({ lang, doctors, onNavigate }: DoctorsPageProps) {
  const t = getTranslation(lang);

  return (
    <div className="bg-[#FAF9F6]">
      <PageHero
        eyebrow={t.nav.doctors}
        title={t.doctorsPage.title}
        subtitle={t.doctorsPage.subtitle}
      />

      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 space-y-12">
        {doctors.map((doc, idx) => {
          const df = getDoctorFields(doc, lang);
          const hasCredentials = Boolean(doc.experience || doc.education || doc.certificates || doc.achievements);
          return (
            <EditorialReveal key={doc.id} delay={Math.min(idx * 0.06, 0.18)}>
              <article className="group luxury-card rounded-2xl border border-[#E5E0D5] bg-white overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch hover:border-[#B5945B]">
                <div className="lg:col-span-4 relative min-h-[360px] bg-[#EFECE6] overflow-hidden">
                  <ClinicImage
                    src={doc.photo_url}
                    alt={doc.name}
                    className="w-full h-full object-cover object-top editorial-image-zoom"
                  />
                  <div
                    className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#0F1D2E]/35 to-transparent pointer-events-none"
                    aria-hidden="true"
                  />
                </div>
                <div className="lg:col-span-8 p-9 sm:p-11 flex flex-col justify-between space-y-7">
                  <div className="space-y-6">
                    <div>
                      <div className="text-xs font-medium tracking-[0.08em] text-[#8F713D] mb-2">{df.specialty}</div>
                      <h2 className="font-serif text-3xl sm:text-4xl text-[#0F1D2E]">{doc.name}</h2>
                    </div>

                    <div className="space-y-2">
                      <div className="text-xs uppercase tracking-[0.1em] text-[#6B7280]">{t.doctorsPage.directions}</div>
                      <p className="text-sm sm:text-base text-[#1F2937] leading-[1.7]">{df.directions}</p>
                    </div>

                    {hasCredentials ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-5 border-t border-[#E5E0D5]">
                        {doc.experience && (
                          <div>
                            <div className="text-xs text-[#6B7280]">{t.doctorsPage.experience}</div>
                            <div className="text-sm font-medium text-[#0F1D2E] mt-1">{doc.experience}</div>
                          </div>
                        )}
                        {doc.education && (
                          <div>
                            <div className="text-xs text-[#6B7280]">{t.doctorsPage.education}</div>
                            <div className="text-sm text-[#1F2937] mt-1">{doc.education}</div>
                          </div>
                        )}
                        {doc.certificates && (
                          <div>
                            <div className="text-xs text-[#6B7280]">{t.doctorsPage.certificates}</div>
                            <div className="text-sm text-[#1F2937] mt-1">{doc.certificates}</div>
                          </div>
                        )}
                        {doc.achievements && (
                          <div>
                            <div className="text-xs text-[#6B7280]">{t.doctorsPage.achievements}</div>
                            <div className="text-sm text-[#1F2937] mt-1">{doc.achievements}</div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="text-xs text-[#6B7280] pt-5 border-t border-[#E5E0D5]">
                        {t.doctorsPage.clinicVerifiedNote}
                      </p>
                    )}
                  </div>

                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => onNavigate(`/booking?doctor=${doc.id}`)}
                      className="inline-flex items-center gap-2 px-7 py-3.5 rounded-md bg-[#0F1D2E] text-white text-sm font-medium hover:bg-[#192D46] shadow-[0_4px_14px_rgba(15,29,46,0.16)] transition-all cursor-pointer"
                    >
                      {t.sections.bookWithDoctor}
                      <ArrowRight className="w-4 h-4 text-[#DFCEAE]" />
                    </button>
                  </div>
                </div>
              </article>
            </EditorialReveal>
          );
        })}

        <div className="pt-8">
          <HairlineRule />
        </div>

        <ClinicalScopeSection lang={lang} onNavigate={onNavigate} />
      </div>
    </div>
  );
}
