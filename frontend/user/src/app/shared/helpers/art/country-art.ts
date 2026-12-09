import type { CountryArt } from "../../../app-interfaces";

/**
 * Country drawn when a listing's country has no scene of its own: Togo,
 * the starting point of every road.
 */
export const FALLBACK_ART_CODE = "TG";

/**
 * Scene colours and CSS flag of every country with a paper-cut landmark.
 * Sky top, sky bottom, back hill, front hill: order carries meaning.
 * Consumed by SceneComponent and CountryFlagComponent.
 */
export const COUNTRY_ART: Readonly<Record<string, CountryArt>> = {
  BE: {
    flag: "linear-gradient(90deg,#000 33%,#fdda24 33% 66%,#ef3340 66%)",
    sky: ["#ffcf5c", "#fff3c9", "#8cb463", "#5c8c47"],
  },
  CA: {
    flag: "linear-gradient(90deg,#d52b1e 26%,#fff 26% 74%,#d52b1e 74%)",
    sky: ["#f59e6b", "#fde3c7", "#55836a", "#2f5d45"],
  },
  CN: {
    flag: "linear-gradient(#de2910,#de2910)",
    sky: ["#f08a7e", "#fde1dc", "#80aa6b", "#53824c"],
  },
  DE: {
    flag: "linear-gradient(#000 33%,#dd0000 33% 66%,#ffce00 66%)",
    sky: ["#86cbb9", "#e3f4ef", "#6ea65b", "#407c47"],
  },
  FR: {
    flag: "linear-gradient(90deg,#0055a4 33%,#fff 33% 66%,#ef4135 66%)",
    sky: ["#7cc4f2", "#d8effd", "#86b86f", "#558f4c"],
  },
  GB: {
    flag: "linear-gradient(#012169,#012169)",
    sky: ["#a9bccf", "#e9eff4", "#7ea47b", "#567f59"],
  },
  MA: {
    flag: "linear-gradient(#c1272d,#c1272d)",
    sky: ["#f29a4f", "#fde2c2", "#d68a50", "#b0653a"],
  },
  TG: {
    flag: "linear-gradient(#006a4e 20%,#ffce00 20% 40%,#006a4e 40% 60%,#ffce00 60% 80%,#006a4e 80%)",
    sky: ["#7cc4f2", "#e3f4ec", "#6ea65b", "#407c47"],
  },
  US: {
    flag: "repeating-linear-gradient(#b22234 0 2px,#fff 2px 4px)",
    sky: ["#6fb0e6", "#d9edfb", "#7aa7c7", "#4c7fa8"],
  },
};
