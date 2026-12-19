import type { CSSProperties } from "react";
import styles from "./welcome-intro.module.css";

const WORD = [..."Bienvenue"];

/**
 * Runs before the first paint. sessionStorage belongs to the tab and survives a reload, so the
 * intro plays once per new tab. A tab opened in the background waits until it is looked at.
 */
const START = `try{
  if(!sessionStorage.getItem("louha-welcome")&&!matchMedia("(prefers-reduced-motion: reduce)").matches){
    var d=document,h=d.documentElement;
    var play=function(){if(!d.hidden){h.dataset.welcome="play";sessionStorage.setItem("louha-welcome","1");d.removeEventListener("visibilitychange",play)}};
    h.dataset.welcome="wait";d.addEventListener("visibilitychange",play);play();
  }
}catch(e){}`;

/** "Bienvenue" comes out of a blur, then melts away as the page sharpens behind it. CSS only. */
export function WelcomeIntro() {
  return (
    <>
      {/* biome-ignore lint/security/noDangerouslySetInnerHtml: constant script, see START */}
      <script dangerouslySetInnerHTML={{ __html: START }} />
      <div aria-hidden className={styles.overlay}>
        <div className={styles.veil} />
        <div className={styles.glow} />
        <p className={styles.word}>
          {WORD.map((letter, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: the letters never change
            <span key={i} className={styles.letter} style={{ "--i": i } as CSSProperties}>
              {letter}
            </span>
          ))}
        </p>
      </div>
    </>
  );
}
