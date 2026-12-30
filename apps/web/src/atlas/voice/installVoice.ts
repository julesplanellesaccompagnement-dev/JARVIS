// [Atlas] A39 : installe Estelle, la voix française. Jarvis : seulement après un clic sur « Install », car elle pèse
// environ 380 Mo ; ensuite Réglages › Voice décide.
import type { PreparedConnection } from "@t3tools/client-runtime/connection";
import {
  downloadSpeechSynthesisModel,
  getSpeechSynthesisTimings,
  startSpeechSynthesis,
} from "@t3tools/client-runtime/voice-input";
import {
  DEFAULT_READ_ALOUD_SETTINGS,
  WORD_TIMING_MODEL_ID,
  type ReadAloudSettings,
} from "@t3tools/contracts/readAloud";

import {
  ensureClientSettingsHydrated,
  getClientSettings,
  updateClientSettings,
} from "../../hooks/useSettings";
import { toastManager } from "../../components/ui/toast";
import { runEnvironmentSpeech } from "../../speech/runEnvironmentSpeech";

const DONE = "atlas:estelle-installed";
const WANTED = "atlas:estelle-wanted";
let isInstalling = false;
let server: PreparedConnection | null = null;

/** Le serveur de ce PC est joint : finit une installation demandée puis coupée. */
export function connectVoice(prepared: PreparedConnection) {
  server = prepared;
  if (localStorage.getItem(WANTED)) void installEstelle(prepared);
}
/** Faux : le serveur de ce PC n'est pas encore joint. */
export function requestEstelle() {
  localStorage.setItem(WANTED, "yes");
  if (server === null) return false;
  void installEstelle(server);
  return true;
}

async function installEstelle(prepared: PreparedConnection) {
  if (isInstalling || localStorage.getItem(DONE)) return;
  isInstalling = true;
  const estelle: ReadAloudSettings = {
    ...DEFAULT_READ_ALOUD_SETTINGS,
    provider: "local",
    environmentId: prepared.environmentId,
    model: "pocket-tts-french",
    voice: "Estelle",
    language: "fr",
  };
  try {
    await ensureClientSettingsHydrated();
    if (getClientSettings().readAloud.provider !== "off") return;
    for (const model of [estelle.model, WORD_TIMING_MODEL_ID])
      await runEnvironmentSpeech(downloadSpeechSynthesisModel(prepared, model));
    // Au tout premier son, puis aux premiers mots calés, la carte graphique prépare ses programmes : une
    // vingtaine de secondes chacun. Autant que ce soit ici plutôt qu'au premier clic.
    const { token } = await runEnvironmentSpeech(
      startSpeechSynthesis(prepared, "local", { ...estelle, text: "Bonjour, je suis Estelle." }),
    );
    // Une question reste sans réponse 10 s au plus.
    for (let asked = 0; asked < 4; asked++) {
      const { words } = await runEnvironmentSpeech(getSpeechSynthesisTimings(prepared, token, 0));
      if (words.length > 0) break;
    }
    await updateClientSettings({ readAloud: estelle });
    localStorage.setItem(DONE, "yes");
    toastManager.add({ type: "success", title: "Estelle is ready to read aloud" });
  } catch (cause) {
    // Sans réseau, par exemple : nouvel essai au prochain lancement.
    console.warn("Jarvis could not install Estelle yet.", cause);
  } finally {
    isInstalling = false;
  }
}
