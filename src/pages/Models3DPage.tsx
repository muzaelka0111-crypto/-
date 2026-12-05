import type { Language } from '../types.ts';
import { getTranslation } from '../i18n/translations.ts';
import { PageHero } from '../components/PageHero.tsx';
import { Dental3DViewer } from '../components/Dental3DViewer.tsx';
import { ClinicalScopeSection } from '../components/ClinicalScopeSection.tsx';
import { HairlineRule } from '../components/EditorialMotion.tsx';

interface Models3DPageProps {
  lang: Language;
  onNavigate: (path: string) => void;
}

export function Models3DPage({ lang, onNavigate }: Models3DPageProps) {
  const t = getTranslation(lang);

  return (
    <div className="bg-[#FAF9F6]">
      <PageHero
        eyebrow={t.models3d.eyebrow}
        title={t.models3d.title}
        subtitle={t.models3d.subtitle}
      />

      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 space-y-24">
        <Dental3DViewer
          lang={lang}
          initialModel="implant"
          onBookService={(slug) => onNavigate(`/booking?service=${slug}`)}
        />

        <HairlineRule />

        <ClinicalScopeSection lang={lang} onNavigate={onNavigate} />
      </div>
    </div>
  );
}
