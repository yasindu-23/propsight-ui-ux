import { Instrument_Serif } from "next/font/google";

/** The signed-in app's serif (greeting and big numbers), as on staging. Everything else stays Inter. */
export const appSerif = Instrument_Serif({ subsets: ["latin"], weight: "400", variable: "--font-instrument", display: "swap" });
