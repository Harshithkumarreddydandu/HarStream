export const DEFAULT_LANGUAGE = "en-US";

export const LANGUAGE_OPTIONS = [
  { code: "en-US", label: "English" },
  { code: "hi-IN", label: "Hindi" },
  { code: "te-IN", label: "Telugu" },
  { code: "es-ES", label: "Spanish" },
  { code: "fr-FR", label: "French" },
  { code: "ja-JP", label: "Japanese" },
];

export const getPreferredLanguage = () => {
  if (typeof window === "undefined") return DEFAULT_LANGUAGE;
  return localStorage.getItem("harstream_language") || DEFAULT_LANGUAGE;
};

export const setPreferredLanguage = (language) => {
  if (typeof window === "undefined") return language;
  localStorage.setItem("harstream_language", language);
  return language;
};

export const getLanguageLabel = (code) => {
  const option = LANGUAGE_OPTIONS.find((item) => item.code === code);
  return option ? option.label : "English";
};
