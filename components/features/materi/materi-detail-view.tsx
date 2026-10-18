"use client";

import React from "react";
import {
  BookOpen,
  Calendar,
  Clock,
  MapPin,
  User,
  Users,
  CheckCircle2,
} from "lucide-react";
import { useTranslation } from "@/store/i18n-store";
import type { TrainingMaterial } from "@/lib/api/materials/materials.schemas";
import { looksLikeHtml, stripHtml } from "@/lib/api/materials/materials.catalog";
import { getLocalizedText } from "@/lib/api/home/home.catalog";

export interface MateriSessionInfo {
  id?: string;
  dayName?: string;
  fullDate?: string;
  time?: string;
  location?: string;
  coach?: string;
  ku?: string;
  materi?: string;
  training_focus_description?: string;
  session?: any;
}

export interface MateriDetailViewProps {
  session: MateriSessionInfo;
  material?: TrainingMaterial | null;
  isLoading?: boolean;
}

const MATERI_HTML_TAGS = new Set([
  "P",
  "BR",
  "STRONG",
  "B",
  "EM",
  "I",
  "U",
  "S",
  "UL",
  "OL",
  "LI",
  "H1",
  "H2",
  "H3",
  "H4",
  "BLOCKQUOTE",
  "A",
  "SPAN",
  "DIV",
  "FIGURE",
  "FIGCAPTION",
  "IMG",
  "TABLE",
  "THEAD",
  "TBODY",
  "TR",
  "TH",
  "TD",
  "HR",
  "SUB",
  "SUP",
]);

function sanitizeMateriHtml(dirty: string): string {
  if (typeof window === "undefined") return stripHtml(dirty);
  const doc = new DOMParser().parseFromString(dirty, "text/html");

  const walk = (node: Node) => {
    for (const child of Array.from(node.childNodes)) {
      if (child.nodeType !== Node.ELEMENT_NODE) continue;
      const el = child as HTMLElement;
      if (!MATERI_HTML_TAGS.has(el.tagName)) {
        const text = doc.createTextNode(el.textContent || "");
        node.replaceChild(text, el);
        continue;
      }

      for (const attr of Array.from(el.attributes)) {
        const name = attr.name.toLowerCase();
        if (name.startsWith("on") || name === "style" || name === "class") {
          el.removeAttribute(attr.name);
          continue;
        }
        if (el.tagName === "A" && name === "href") {
          const href = attr.value.trim();
          if (!/^(https?:|mailto:|#|\/)/i.test(href)) {
            el.removeAttribute("href");
          } else {
            el.setAttribute("target", "_blank");
            el.setAttribute("rel", "noopener noreferrer");
          }
          continue;
        }
        if (el.tagName === "IMG" && (name === "src" || name === "alt")) {
          if (name === "src" && !/^(https?:|\/)/i.test(attr.value.trim())) {
            el.removeAttribute("src");
          }
          continue;
        }
        if (!["href", "src", "alt", "target", "rel"].includes(name)) {
          el.removeAttribute(attr.name);
        }
      }
      walk(el);
    }
  };

  walk(doc.body);
  return doc.body.innerHTML;
}

export function MateriRichText({ content }: { content: string }) {
  const html = looksLikeHtml(content) ? sanitizeMateriHtml(content) : "";

  if (!looksLikeHtml(content)) {
    return (
      <p className="text-sm font-medium text-slate-700 leading-relaxed whitespace-pre-wrap break-words">
        {content}
      </p>
    );
  }

  return (
    <div
      className="materi-richtext text-sm text-slate-700 leading-relaxed break-words"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

export function MateriDetailView({
  session,
  material,
  isLoading = false,
}: MateriDetailViewProps) {
  const { t } = useTranslation();
  const rawTitle = material?.title || session.materi || "Materi Latihan";
  const title = getLocalizedText(rawTitle) || "Materi Latihan";
  const rawTrainingFocusDesc =
    (material as any)?.training_focus_description ||
    material?.description ||
    material?.objective ||
    session.training_focus_description ||
    (session.session as any)?.training_focus_description ||
    (session.session as any)?.trainingFocusDescription ||
    material?.notes;
  const trainingFocusDesc = getLocalizedText(rawTrainingFocusDesc);

  const rawDescription = getLocalizedText(material?.description);
  const rawObjective = getLocalizedText(material?.objective);
  const rawNotes = getLocalizedText(material?.notes);

  const body = [
    trainingFocusDesc,
    rawDescription,
    rawObjective,
    rawNotes,
  ].find((value) => {
    if (!value?.trim()) return false;
    if (looksLikeHtml(value)) return true;
    return value.trim() !== title.trim();
  });
  const steps = material?.steps ?? [];
  const equipment = material?.equipment ?? [];
  const hasBody = Boolean(body?.trim() || steps.length > 0 || equipment.length > 0);

  return (
    <div className="p-5 max-w-lg mx-auto w-full space-y-4 animate-in slide-in-from-right-4 fade-in duration-200">
      {/* HERO CARD */}
      <div className="bg-white border border-slate-100 p-5 rounded-3xl shadow-[0_2px_12px_rgba(0,0,0,0.02)] space-y-3">
        <div className="inline-flex items-center gap-1.5 bg-sky-50 text-sky-700 text-[10px] font-bold px-2.5 py-1 rounded-full border border-sky-100 uppercase tracking-wider">
          <BookOpen className="w-3.5 h-3.5" />
          {t("student_schedule_detail_label")}
        </div>
        <h2 className="text-lg font-bold text-slate-900 leading-tight">{title}</h2>
        
        <div className="space-y-2 text-xs text-slate-600 font-medium pt-1">
          {session.dayName && session.fullDate && (
            <div className="flex items-center">
              <Calendar className="w-4 h-4 text-sky-500 mr-2 flex-shrink-0" />
              <span>
                {session.dayName}, {session.fullDate}
              </span>
            </div>
          )}
          {session.time && (
            <div className="flex items-center">
              <Clock className="w-4 h-4 text-sky-500 mr-2 flex-shrink-0" />
              <span>{session.time}</span>
            </div>
          )}
          {session.location && (
            <div className="flex items-center">
              <MapPin className="w-4 h-4 text-rose-500 mr-2 flex-shrink-0" />
              <span>{getLocalizedText(session.location)}</span>
            </div>
          )}
          {session.coach && session.coach !== "Coach SSB" && session.coach !== "Coach Akademi" && session.coach !== "-" && (
            <div className="flex items-center">
              <User className="w-4 h-4 text-amber-500 mr-2 flex-shrink-0" />
              <span>
                {t("student_schedule_coach_label")}: <strong className="text-slate-900">{getLocalizedText(session.coach)}</strong>
              </span>
            </div>
          )}
        </div>

        {session.ku && (
          <div className="pt-1">
            <span className="inline-flex items-center gap-1.5 bg-slate-100 text-slate-700 text-xs font-semibold px-3 py-1 rounded-xl">
              <Users className="w-3.5 h-3.5 text-slate-500" />
              {getLocalizedText(session.ku)}
            </span>
          </div>
        )}
      </div>

      {/* BODY CONTENT */}
      {isLoading ? (
        <div className="bg-white border border-slate-100 rounded-3xl p-5 space-y-3">
          <p className="sr-only">{t("student_schedule_detail_loading")}</p>
          <div className="h-4 w-28 bg-slate-200/80 rounded-md animate-pulse" />
          <div className="h-20 bg-slate-100 rounded-2xl animate-pulse" />
          <div className="h-12 bg-slate-100 rounded-2xl animate-pulse" />
          <div className="h-12 bg-slate-100 rounded-2xl animate-pulse" />
        </div>
      ) : !hasBody ? (
        <div className="bg-white border border-slate-200/80 rounded-3xl p-8 text-center space-y-2 shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center mx-auto border border-sky-100">
            <BookOpen className="w-6 h-6" />
          </div>
          <p className="text-xs text-slate-500">{t("student_schedule_detail_empty")}</p>
        </div>
      ) : (
        <div className="bg-white border border-slate-100 rounded-3xl p-5 shadow-[0_2px_12px_rgba(0,0,0,0.02)] space-y-4">
          {body?.trim() && (
            <div>
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                Rincian Materi Latihan
              </span>
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 min-h-0">
                <MateriRichText content={body} />
              </div>
            </div>
          )}

          {steps.length > 0 && (
            <div className="space-y-3">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                {t("student_schedule_detail_steps")}
              </span>
              {steps.map((step, idx) => (
                <div
                  key={`${idx}-${step.slice(0, 24)}`}
                  className="flex items-start space-x-3 bg-white border border-slate-200 p-3.5 rounded-2xl text-xs sm:text-sm text-slate-700 font-medium leading-relaxed"
                >
                  <div className="w-5 h-5 rounded-full bg-emerald-50 flex items-center justify-center shrink-0 border border-emerald-100 mt-0.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <MateriRichText content={step} />
                  </div>
                </div>
              ))}
            </div>
          )}

          {equipment.length > 0 && (
            <div>
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                {t("student_schedule_detail_equipment")}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {equipment.map((item) => (
                  <span
                    key={item}
                    className="bg-slate-100 text-slate-700 text-[11px] font-semibold px-2.5 py-1 rounded-xl"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
