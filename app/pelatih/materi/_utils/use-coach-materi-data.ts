import { useMemo, useEffect } from "react";
import {
  useCoachProfile,
  useCoachSquads,
  formatKelompokUsia,
} from "@/lib/api/coach/use-coach";
import { useCoachSchedules } from "@/lib/api/schedules/use-schedules";
import {
  useEmployeeSessionFilters,
  useEmployeeSquads,
  useEmployeeSessions,
} from "@/lib/api/employee/use-employee";
import type { SquadItem } from "@/lib/api/coach/coach-attendance.types";
import type { AuthUser } from "@/lib/api/auth/auth.schemas";
import {
  formatToIsoDate,
  isApiId,
  MONTH_NAMES,
  MONTH_SHORT_NAMES,
  DAY_NAMES,
  type FilterScope,
  type TrainingMaterial,
  type MaterialGroup,
} from "./index";

interface UseCoachMateriDataParams {
  user: AuthUser | null;
  isStaff: boolean;
  selectedSquadId: string;
  setSelectedSquadId: (id: string) => void;
  selectedAgeClassId: string | number | undefined;
  setSelectedAgeClassId: (id: string | number | undefined) => void;
  kuFilter: string;
  modalSearch: string;
  filterScope: FilterScope;
  currentWeekMonday: Date;
  currentMonthDate: Date;
}

export function useCoachMateriData({
  user,
  isStaff,
  selectedSquadId,
  setSelectedSquadId,
  selectedAgeClassId,
  setSelectedAgeClassId,
  kuFilter,
  modalSearch,
  filterScope,
  currentWeekMonday,
  currentMonthDate,
}: UseCoachMateriDataParams) {
  const { data: coachProfile } = useCoachProfile({ enabled: !isStaff });
  const currentCoachName = coachProfile?.full_name || coachProfile?.name || "";

  const { data: apiSquads } = useCoachSquads({ enabled: !isStaff });

  // Metadata filter employee hanya dipakai saat actor aktif memang employee.
  const { data: rawSessionFilters } = useEmployeeSessionFilters(
    undefined,
    { enabled: isStaff }
  );
  const { data: employeeSquads = [] } = useEmployeeSquads(undefined, { enabled: isStaff });

  const ageClassMap = useMemo(() => {
    const map = new Map<string, string>();
    const apiClasses =
      rawSessionFilters?.age_classes ||
      rawSessionFilters?.data?.age_classes ||
      rawSessionFilters?.age_groups ||
      rawSessionFilters?.data?.age_groups ||
      rawSessionFilters?.classes ||
      rawSessionFilters?.data?.classes;

    if (Array.isArray(apiClasses)) {
      apiClasses.forEach((ageClass: any) => {
        const rawName =
          ageClass?.name ||
          ageClass?.title ||
          ageClass?.code ||
          (ageClass?.age ? `U ${ageClass.age}` : "");
        if (ageClass?.id && rawName) {
          map.set(
            String(ageClass.id),
            formatKelompokUsia(String(rawName)).replace(/^U-?/i, "U ")
          );
        }
      });
    }

    return map;
  }, [rawSessionFilters]);

  const dynamicKuOptions = useMemo(() => {
    const options: { id?: string | number; label: string; value: string }[] = [
      { label: "Semua", value: "ALL", id: undefined },
    ];
    const seen = new Set<string>();
    const apiClasses =
      rawSessionFilters?.age_classes ||
      rawSessionFilters?.data?.age_classes ||
      rawSessionFilters?.age_groups ||
      rawSessionFilters?.data?.age_groups ||
      rawSessionFilters?.classes ||
      rawSessionFilters?.data?.classes;

    if (Array.isArray(apiClasses) && apiClasses.length > 0) {
      apiClasses.forEach((ageClass: any) => {
        const rawName =
          ageClass?.name ||
          ageClass?.title ||
          ageClass?.code ||
          (ageClass?.age ? `U ${ageClass.age}` : `ID-${ageClass?.id}`);
        const formatted = formatKelompokUsia(String(rawName)).replace(/^U-?/i, "U ");
        if (formatted && !seen.has(formatted)) {
          seen.add(formatted);
          options.push({ id: ageClass?.id, label: formatted, value: formatted });
        }
      });
      return options;
    }

    const squadsSource = isStaff
      ? (Array.isArray(employeeSquads) && employeeSquads.length > 0
          ? employeeSquads
          : rawSessionFilters?.squads ||
            rawSessionFilters?.data?.squads ||
            (Array.isArray(rawSessionFilters?.data) ? rawSessionFilters.data : null) ||
            (Array.isArray(rawSessionFilters) ? rawSessionFilters : null))
      : apiSquads;

    if (Array.isArray(squadsSource)) {
      squadsSource.forEach((squad: any) => {
        const ageClassId = squad?.age_class_id || squad?.age_class?.id;
        const rawName =
          (ageClassId ? ageClassMap.get(String(ageClassId)) : undefined) ||
          squad?.age_class?.name ||
          squad?.age_class?.code ||
          squad?.age_class_name ||
          (typeof squad?.age_class === "string" ? squad.age_class : null) ||
          squad?.age_group ||
          squad?.age_category ||
          squad?.ku;
        if (rawName) {
          const formatted = formatKelompokUsia(String(rawName)).replace(/^U-?/i, "U ");
          if (formatted && !seen.has(formatted)) {
            seen.add(formatted);
            options.push({ id: ageClassId, label: formatted, value: formatted });
          }
        }
      });
    }

    return options;
  }, [isStaff, employeeSquads, rawSessionFilters, apiSquads, ageClassMap]);

  const availableSquads: SquadItem[] = useMemo(() => {
    const rawList = isStaff
      ? (Array.isArray(employeeSquads) && employeeSquads.length > 0
          ? employeeSquads
          : rawSessionFilters?.squads ||
            rawSessionFilters?.data?.squads ||
            (Array.isArray(rawSessionFilters?.data) ? rawSessionFilters.data : null) ||
            (Array.isArray(rawSessionFilters) ? rawSessionFilters : null))
      : apiSquads;

    if (!Array.isArray(rawList) || rawList.length === 0) return [];

    return rawList.map((squad: any, index: number) => {
      const ageClassId = String(squad?.age_class_id || squad?.age_class?.id || "").trim();
      let ku = ageClassId ? ageClassMap.get(ageClassId) : undefined;

      if (!ku) {
        const rawKu =
          squad?.age_class?.name ||
          squad?.age_class?.code ||
          squad?.age_class_name ||
          (typeof squad?.age_class === "string" ? squad.age_class : null) ||
          squad?.age_group ||
          squad?.age_category ||
          squad?.ku;
        if (rawKu) ku = formatKelompokUsia(String(rawKu)).replace(/^U-?/i, "U ");
      }

      if (!ku && squad?.name) {
        const match = String(squad.name).match(/U[- ]?(\d+)/i);
        if (match) ku = `U ${match[1]}`;
      }

      const teamName =
        squad?.name ||
        squad?.team_name ||
        (ku ? `${ku} (Tim ${index + 1})` : `Tim ${index + 1}`);
      const coachName =
        squad?.coach?.full_name ||
        squad?.coach?.name ||
        squad?.coach_name ||
        squad?.head_coach ||
        squad?.instructor ||
        "";

      return {
        id: String(squad.id || `sq-${index}`),
        ku: ku || "",
        ageClassId: ageClassId || undefined,
        age_class_id: ageClassId || undefined,
        teamName,
        shortName: squad?.short_name || teamName,
        name: squad?.name || teamName,
        ageCategory:
          squad?.age_category ||
          squad?.age_class?.description ||
          squad?.description ||
          (ku ? `Kelompok Usia ${ku}` : ""),
        schedule: squad?.schedule || squad?.training_schedule || squad?.days_schedule || "",
        field: squad?.field || squad?.location || "",
        headCoach: coachName,
        students: Array.isArray(squad?.students) ? squad.students : [],
      };
    });
  }, [isStaff, rawSessionFilters, apiSquads, ageClassMap]);

  useEffect(() => {
    if (isStaff && availableSquads.length > 0 && !selectedSquadId) {
      const firstSquad = availableSquads[0];
      setSelectedSquadId(firstSquad.id);
      if (firstSquad.ageClassId) setSelectedAgeClassId(firstSquad.ageClassId);
    }
  }, [availableSquads, isStaff, selectedSquadId, setSelectedSquadId, setSelectedAgeClassId]);

  const apiQueryParams = useMemo(() => {
    const params: Record<string, string | number> = {};
    let resolvedAgeClassId = selectedAgeClassId;

    if (!resolvedAgeClassId && kuFilter && kuFilter !== "ALL") {
      const selectedOption = dynamicKuOptions.find(
        (option) =>
          option.value.toLowerCase() === kuFilter.toLowerCase() ||
          option.label.toLowerCase() === kuFilter.toLowerCase()
      );
      if (selectedOption?.id) resolvedAgeClassId = selectedOption.id;
    }

    let resolvedSquadId: string | number | undefined;
    if (selectedSquadId && selectedSquadId !== "ALL" && selectedSquadId !== "u12-utama") {
      const selectedSquad = availableSquads.find(
        (squad) => String(squad.id) === String(selectedSquadId)
      );
      if (selectedSquad && isApiId(selectedSquad.id)) {
        resolvedSquadId = selectedSquad.id;
        if (!resolvedAgeClassId && selectedSquad.ageClassId) {
          resolvedAgeClassId = selectedSquad.ageClassId;
        }
      } else if (isApiId(selectedSquadId)) {
        resolvedSquadId = selectedSquadId;
      }
    }

    if (resolvedAgeClassId && isApiId(resolvedAgeClassId)) {
      params.age_class_id = resolvedAgeClassId;
    }
    if (resolvedSquadId && isApiId(resolvedSquadId)) {
      params.squad_id = resolvedSquadId;
    }

    return params;
  }, [availableSquads, dynamicKuOptions, kuFilter, selectedAgeClassId, selectedSquadId]);

  const {
    data: apiSchedulesData,
    isLoading: isSchedulesLoading,
    refetch: refetchSchedules,
  } = useCoachSchedules(apiQueryParams, { enabled: !isStaff });
  const { data: empSessionsData } = useEmployeeSessions(apiQueryParams, { enabled: isStaff });

  const rawSessionsList = useMemo<any[]>(() => {
    const sources = [apiSchedulesData, empSessionsData, rawSessionFilters];
    for (const src of sources) {
      if (!src) continue;
      if (Array.isArray(src) && src.length > 0) return src;
      const obj = src as any;
      if (Array.isArray(obj.sessions) && obj.sessions.length > 0) return obj.sessions;
      if (Array.isArray(obj.schedules) && obj.schedules.length > 0) return obj.schedules;
      if (Array.isArray(obj.data) && obj.data.length > 0) return obj.data;
      if (Array.isArray(obj.items) && obj.items.length > 0) return obj.items;
      if (obj.data && typeof obj.data === "object") {
        if (Array.isArray(obj.data.sessions) && obj.data.sessions.length > 0) return obj.data.sessions;
        if (Array.isArray(obj.data.schedules) && obj.data.schedules.length > 0) return obj.data.schedules;
        if (Array.isArray(obj.data.data) && obj.data.data.length > 0) return obj.data.data;
        if (Array.isArray(obj.data.items) && obj.data.items.length > 0) return obj.data.items;
      }
    }
    return [];
  }, [apiSchedulesData, empSessionsData, rawSessionFilters]);

  const squadMap = useMemo(() => {
    const map = new Map<string, any>();
    if (Array.isArray(apiSquads)) {
      apiSquads.forEach((sq: any) => {
        if (sq.id != null) map.set(String(sq.id), sq);
      });
    }
    return map;
  }, [apiSquads]);

  const coachPrimarySquad = useMemo(() => {
    if (Array.isArray(apiSquads) && apiSquads.length > 0) {
      const first = apiSquads[0];
      const validKu = (val: any) => {
        if (!val || typeof val !== "string") return "";
        if (/^[a-z0-9_-]+_[0-9]+/i.test(val) || val.startsWith("tim_")) return "";
        return formatKelompokUsia(val);
      };
      const rawKu =
        validKu(first.age_group) ||
        validKu(first.kelompok_usia) ||
        validKu(first.age_class) ||
        validKu(coachProfile?.kelompok_usia) ||
        "";
      const ku = rawKu || "";
      const title = first.name || (ku ? `Kelas ${ku}` : "Skuad Binaan");
      return { ku, title, squad: first };
    }
    if (coachProfile?.kelompok_usia) {
      const ku = formatKelompokUsia(String(coachProfile.kelompok_usia));
      return { ku, title: `Kelas ${ku}`, squad: null };
    }
    return null;
  }, [apiSquads, coachProfile?.kelompok_usia]);

  const resolveSquadName = (sch: any) => {
    if (!sch) return null;
    const squadId = sch.squad_id != null ? String(sch.squad_id) : null;

    let matchedSquad = sch.squad || (squadId ? squadMap.get(squadId) : null);
    if (!matchedSquad && Array.isArray(apiSquads) && apiSquads.length > 0 && squadId) {
      matchedSquad = apiSquads.find((sq: any) => String(sq.id) === squadId);
    }

    const extractValidKu = (val: any): string | null => {
      if (!val || typeof val !== "string") return null;
      if (/^[a-z0-9_-]+_[0-9]+/i.test(val) || val.toLowerCase().startsWith("tim_")) return null;
      const formatted = formatKelompokUsia(val);
      return formatted || null;
    };

    const cleanSquadName = (val: any): string | null => {
      if (!val || typeof val !== "string") return null;
      let trimmed = val.trim();
      if (/^tim_([a-z]+)_[0-9]+/i.test(trimmed)) {
        const match = trimmed.match(/^tim_([a-z]+)/i);
        if (match && match[1]) {
          trimmed = `Tim ${match[1].charAt(0).toUpperCase() + match[1].slice(1)}`;
        }
      }
      return trimmed || null;
    };

    const directKu =
      extractValidKu(matchedSquad?.age_group) ||
      extractValidKu(sch.squad?.age_group) ||
      extractValidKu(sch.age_group) ||
      extractValidKu(matchedSquad?.kelompok_usia) ||
      extractValidKu(matchedSquad?.age_category) ||
      extractValidKu(sch.kelompok_usia) ||
      extractValidKu(sch.batch?.name) ||
      extractValidKu(sch.batch_name) ||
      extractValidKu(coachProfile?.kelompok_usia);

    const rawSquadTitle =
      matchedSquad?.name ||
      matchedSquad?.nama ||
      matchedSquad?.title ||
      sch.squad?.name ||
      sch.squad_name ||
      null;

    const squadTitle = cleanSquadName(rawSquadTitle);

    if (directKu && squadTitle) {
      if (!squadTitle.toLowerCase().includes(directKu.toLowerCase())) {
        return `${directKu} (${squadTitle})`;
      }
      return squadTitle;
    }

    if (directKu) return directKu;
    if (squadTitle) return squadTitle;
    if (coachPrimarySquad) return coachPrimarySquad.title;
    if (squadId) return `Skuad #${squadId}`;

    return null;
  };

  const displayedCoachSquadTitle = useMemo(() => {
    if (rawSessionsList && rawSessionsList.length > 0) {
      const resolved = resolveSquadName(rawSessionsList[0]);
      if (resolved) return resolved;
    }
    if (coachPrimarySquad?.title) {
      return coachPrimarySquad.title;
    }
    if (coachProfile?.kelompok_usia) {
      const ku = formatKelompokUsia(String(coachProfile.kelompok_usia));
      return `Kelas ${ku}`;
    }
    return "Skuad Binaan";
  }, [rawSessionsList, coachPrimarySquad, coachProfile]);

  const currentSquad = useMemo<SquadItem | null>(() => {
    if (availableSquads.length > 0) {
      return availableSquads.find((squad) => squad.id === selectedSquadId) || availableSquads[0];
    }
    return null;
  }, [availableSquads, selectedSquadId]);

  const modalFilteredSquads = useMemo(() => {
    return availableSquads.filter((sq) => {
      const matchAgeClassId = Boolean(
        selectedAgeClassId &&
        sq.ageClassId &&
        String(sq.ageClassId) === String(selectedAgeClassId)
      );
      const normSqKu = (sq.ku || "").toLowerCase().replace(/[^a-z0-9]/g, "");
      const normFilter = (kuFilter || "").toLowerCase().replace(/[^a-z0-9]/g, "");
      const matchKuName =
        kuFilter === "ALL" ||
        !kuFilter ||
        normSqKu === normFilter ||
        (sq.teamName && sq.teamName.toLowerCase().replace(/[^a-z0-9]/g, "").includes(normFilter)) ||
        (sq.name && sq.name.toLowerCase().replace(/[^a-z0-9]/g, "").includes(normFilter));
      const matchKu = kuFilter === "ALL" ? true : matchAgeClassId || matchKuName;
      const q = modalSearch.toLowerCase().trim();
      const matchSearch =
        q === "" ||
        sq.name.toLowerCase().includes(q) ||
        sq.shortName.toLowerCase().includes(q) ||
        sq.teamName.toLowerCase().includes(q) ||
        sq.ku.toLowerCase().includes(q) ||
        sq.headCoach.toLowerCase().includes(q);
      return matchKu && matchSearch;
    });
  }, [availableSquads, kuFilter, modalSearch, selectedAgeClassId]);

  const allApiMaterials = useMemo<TrainingMaterial[]>(() => {
    if (!rawSessionsList || rawSessionsList.length === 0) return [];

    const mapped = rawSessionsList
      .filter((sch: any) => {
        if (!isStaff) return true;
        if (kuFilter === "ALL") return true;
        const schKu = sch.batch?.name || sch.batch_name || sch.ku || sch.age_group || "";
        return !currentSquad?.ku || schKu.toLowerCase().includes(currentSquad.ku.toLowerCase()) || !schKu;
      })
      .map((sch: any) => {
        const rawDate = sch.session_date || sch.date || sch.tanggal;
        let d = new Date();
        if (rawDate) {
          const parsed = new Date(rawDate);
          if (!isNaN(parsed.getTime())) {
            d = parsed;
          }
        }

        const cleanTitle = (val: any) => {
          if (typeof val !== "string") return null;
          const cleaned = val.replace(/<[^>]*>/g, "").trim();
          return cleaned && cleaned !== "-" ? cleaned : null;
        };

        const nested =
          sch.training_material ||
          sch.material ||
          sch.materi_detail ||
          sch.module ||
          sch.syllabus;

        const rawTitle =
          cleanTitle(sch.training_focus) ||
          cleanTitle(sch.trainingFocus) ||
          cleanTitle(sch.focus) ||
          cleanTitle(nested?.training_focus) ||
          cleanTitle(nested?.title) ||
          cleanTitle(nested?.name) ||
          cleanTitle(nested?.topic) ||
          cleanTitle(sch.topic) ||
          cleanTitle(sch.materi) ||
          cleanTitle(sch.materi_latihan) ||
          cleanTitle(sch.material_title) ||
          cleanTitle(sch.title) ||
          cleanTitle(sch.notes) ||
          cleanTitle(sch.description) ||
          "Sesi Latihan";

        const dayName = DAY_NAMES[d.getDay()] || "Latihan";
        const dateStr = `${d.getDate()} ${MONTH_SHORT_NAMES[d.getMonth()]}`;

        const time =
          sch.start_time && sch.end_time
            ? `${sch.start_time} - ${sch.end_time}`
            : typeof sch.time === "string"
            ? sch.time
            : undefined;

        const location =
          typeof sch.location === "string"
            ? sch.location
            : sch.location?.name || sch.field || sch.venue;

        const coach =
          sch.coach_profile?.full_name ||
          sch.coach_profile?.name ||
          sch.coach_profile?.coach_name ||
          sch.coach_profile?.employee?.full_name ||
          sch.coach_profile?.user?.name ||
          sch.coach?.name ||
          sch.coach?.full_name ||
          sch.coach_name ||
          "Belum ditentukan";

        const ku =
          resolveSquadName(sch) ||
          sch.batch?.name ||
          sch.batch_name ||
          sch.squad?.name ||
          sch.age_group ||
          (coachPrimarySquad ? coachPrimarySquad.title : undefined);

        return {
          id: String(sch.id),
          title: rawTitle,
          dayName,
          dateStr,
          session: sch,
          time,
          location,
          coach,
          ku,
        };
      });

    return mapped.sort((a, b) => {
      const da = new Date(a.session?.session_date || a.session?.date || 0).getTime();
      const db = new Date(b.session?.session_date || b.session?.date || 0).getTime();
      return da - db;
    });
  }, [rawSessionsList, isStaff, kuFilter, currentSquad?.ku, coachPrimarySquad]);

  const weekRangeTitle = useMemo(() => {
    const start = new Date(currentWeekMonday);
    const end = new Date(currentWeekMonday);
    end.setDate(start.getDate() + 6);

    const startDay = start.getDate();
    const endDay = end.getDate();
    const startMonth = MONTH_SHORT_NAMES[start.getMonth()];
    const endMonth = MONTH_SHORT_NAMES[end.getMonth()];
    const year = end.getFullYear();

    if (start.getMonth() === end.getMonth()) {
      return `${startDay} - ${endDay} ${startMonth} ${year}`;
    }
    return `${startDay} ${startMonth} - ${endDay} ${endMonth} ${year}`;
  }, [currentWeekMonday]);

  const monthTitle = useMemo(() => {
    return `${MONTH_NAMES[currentMonthDate.getMonth()]} ${currentMonthDate.getFullYear()}`;
  }, [currentMonthDate]);

  const currentScopeLabel = useMemo(() => {
    if (filterScope === "all") return "Semua";
    if (filterScope === "weekly") return "Mingguan";
    return "Bulanan";
  }, [filterScope]);

  const groupedSections = useMemo<MaterialGroup[]>(() => {
    if (allApiMaterials.length === 0) return [];

    if (filterScope === "weekly") {
      const startIso = formatToIsoDate(currentWeekMonday);
      const endOfWeek = new Date(currentWeekMonday);
      endOfWeek.setDate(currentWeekMonday.getDate() + 6);
      const endIso = formatToIsoDate(endOfWeek);

      const itemsInWeek = allApiMaterials
        .filter((m) => {
          const sDate = m.session?.session_date || m.session?.date;
          if (!sDate) return false;
          const d = new Date(sDate);
          const iso = formatToIsoDate(d);
          return iso >= startIso && iso <= endIso;
        })
        .sort((a, b) => {
          const da = new Date(a.session?.session_date || a.session?.date || 0).getTime();
          const db = new Date(b.session?.session_date || b.session?.date || 0).getTime();
          return da - db;
        });

      if (itemsInWeek.length === 0) return [];

      return [
        {
          id: `week-${startIso}`,
          title: weekRangeTitle,
          items: itemsInWeek,
        },
      ];
    }

    if (filterScope === "monthly") {
      const selectedYear = currentMonthDate.getFullYear();
      const selectedMonth = currentMonthDate.getMonth();
      const shortMonth = MONTH_SHORT_NAMES[selectedMonth];
      const daysInMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate();

      const weekDefs = [
        { index: 0, title: "Minggu 1", dateRange: `1 - 7 ${shortMonth}` },
        { index: 1, title: "Minggu 2", dateRange: `8 - 14 ${shortMonth}` },
        { index: 2, title: "Minggu 3", dateRange: `15 - 21 ${shortMonth}` },
        { index: 3, title: "Minggu 4", dateRange: `22 - ${daysInMonth} ${shortMonth}` },
      ];

      return weekDefs
        .map((wDef) => {
          const items = allApiMaterials
            .filter((m) => {
              const sDate = m.session?.session_date || m.session?.date;
              if (!sDate) return false;
              const d = new Date(sDate);
              if (d.getFullYear() !== selectedYear || d.getMonth() !== selectedMonth) return false;
              const dayNum = d.getDate();
              const weekIndex = Math.min(Math.floor((dayNum - 1) / 7), 3);
              return weekIndex === wDef.index;
            })
            .sort((a, b) => {
              const da = new Date(a.session?.session_date || a.session?.date || 0).getTime();
              const db = new Date(b.session?.session_date || b.session?.date || 0).getTime();
              return da - db;
            });

          return {
            id: `month-week-${wDef.index}`,
            title: wDef.title,
            dateLabel: wDef.dateRange,
            items,
          };
        })
        .filter((g) => g.items.length > 0);
    }

    const monthMap = new Map<string, { title: string; dateLabel: string; items: TrainingMaterial[]; sortKey: number }>();

    allApiMaterials.forEach((item) => {
      const sDate = item.session?.session_date || item.session?.date;
      const d = sDate ? new Date(sDate) : new Date();
      const y = d.getFullYear();
      const m = d.getMonth();
      const key = `${y}-${m}`;
      const sortKey = y * 100 + m;

      if (!monthMap.has(key)) {
        const lastDay = new Date(y, m + 1, 0).getDate();
        monthMap.set(key, {
          title: `Bulan ${MONTH_NAMES[m]} ${y}`,
          dateLabel: `1 - ${lastDay} ${MONTH_SHORT_NAMES[m]}`,
          items: [],
          sortKey,
        });
      }
      monthMap.get(key)!.items.push(item);
    });

    const now = new Date();
    const currentMonthKey = now.getFullYear() * 100 + now.getMonth();

    return Array.from(monthMap.values())
      .sort((a, b) => {
        const aIsUpcoming = a.sortKey >= currentMonthKey;
        const bIsUpcoming = b.sortKey >= currentMonthKey;
        if (aIsUpcoming && bIsUpcoming) return a.sortKey - b.sortKey;
        if (aIsUpcoming && !bIsUpcoming) return -1;
        if (!aIsUpcoming && bIsUpcoming) return 1;
        return a.sortKey - b.sortKey;
      })
      .map((g) => ({
        id: `all-month-${g.sortKey}`,
        title: g.title,
        dateLabel: g.dateLabel,
        items: g.items.sort((a, b) => {
          const da = new Date(a.session?.session_date || a.session?.date || 0).getTime();
          const db = new Date(b.session?.session_date || b.session?.date || 0).getTime();
          return da - db;
        }),
      }));
  }, [allApiMaterials, filterScope, currentWeekMonday, currentMonthDate, weekRangeTitle]);

  const totalCount = useMemo(() => {
    return groupedSections.reduce((acc, g) => acc + g.items.length, 0);
  }, [groupedSections]);

  return {
    currentCoachName,
    dynamicKuOptions,
    availableSquads,
    displayedCoachSquadTitle,
    currentSquad,
    modalFilteredSquads,
    isSchedulesLoading,
    refetchSchedules,
    allApiMaterials,
    weekRangeTitle,
    monthTitle,
    currentScopeLabel,
    groupedSections,
    totalCount,
    resolveSquadName,
  };
}
