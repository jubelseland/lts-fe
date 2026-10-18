import { create } from "zustand";
import { todayIsoDate } from "@/lib/api/injuries/injuries.catalog";
import type {
  InjuryCategoryValue,
  InjurySeverity,
} from "@/lib/api/injuries/injuries.schemas";

type InjuryFormField = "category" | "detail" | "image";
type InjuryFormErrors = Partial<Record<InjuryFormField, string>>;

interface InjuryFormStore {
  view: "list" | "form";
  category: InjuryCategoryValue | "";
  occurredOn: string;
  severity: InjurySeverity;
  detail: string;
  image: File | null;
  errors: InjuryFormErrors;
  openForm: () => void;
  closeForm: () => void;
  setCategory: (category: InjuryCategoryValue) => void;
  setOccurredOn: (occurredOn: string) => void;
  setSeverity: (severity: InjurySeverity) => void;
  setDetail: (detail: string) => void;
  setImage: (image: File | null) => void;
  setErrors: (errors: InjuryFormErrors) => void;
  resetForm: () => void;
}

function createInitialForm() {
  return {
    category: "" as const,
    occurredOn: todayIsoDate(),
    severity: "sedang" as InjurySeverity,
    detail: "",
    image: null as File | null,
    errors: {},
  };
}

export const useInjuryFormStore = create<InjuryFormStore>((set) => ({
  view: "list",
  ...createInitialForm(),
  openForm: () => set({ view: "form", errors: {} }),
  closeForm: () => set({ view: "list", ...createInitialForm() }),
  setCategory: (category) =>
    set((state) => ({
      category,
      errors: { ...state.errors, category: undefined },
    })),
  setOccurredOn: (occurredOn) => set({ occurredOn }),
  setSeverity: (severity) => set({ severity }),
  setDetail: (detail) =>
    set((state) => ({
      detail,
      errors: { ...state.errors, detail: undefined },
    })),
  setImage: (image) =>
    set((state) => ({
      image,
      errors: { ...state.errors, image: undefined },
    })),
  setErrors: (errors) => set({ errors }),
  resetForm: () => set(createInitialForm()),
}));
