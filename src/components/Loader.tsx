"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";

import { markSiteLoaded } from "./siteLoaded";
import styles from "./Loader.module.scss";

gsap.registerPlugin(MotionPathPlugin);

interface LoaderProps {
  name: string;
  role: string;
  lines: { big: string; hand: string }[];
  shots: string[];
}

const SEG = 2; // seconds per frame (3 frames, so about 6s to 100%): long enough to read each line

/**
 * The opening loader, modelled on the reference: crumpled paper, a paper
 * plane flying a lap with a dotted trail, a phone frame flicking through
 * project shots with a line of copy for each, name bottom-left, a 0-100%
 * counter bottom-right and a Skip button. The counter is timed but holds
 * just short of 100% until fonts and images have really loaded. At the end
 * the frame flies into the home page's phone card (if it is on screen) and
 * the paper slides up to reveal the page.
 *
 * It is rendered on the server so it covers the page from the first paint,
 * runs once per full page load, and is skipped for reduced motion and
 * when JavaScript is off.
 */
export function Loader({ name, role, lines, shots }: LoaderProps) {
  const root = useRef<HTMLDivElement>(null);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      markSiteLoaded();
      setGone(true);
      return;
    }

    // hold the page still underneath (smooth scrolling may start a moment later)
    const lock = window.setInterval(() => window.__lenis?.stop(), 50);

    const q = <T extends Element>(s: string) => el.querySelector<T>(`.${s}`)!;
    const frame = q<HTMLElement>(styles.frame);
    const imgs = gsap.utils.toArray<HTMLImageElement>(`.${styles.frame} img`, el);
    const big = q<HTMLElement>(styles.big);
    const hand = q<HTMLElement>(styles.hand);
    const count = q<HTMLElement>(styles.count).querySelector("span")!;
    const plane = q<SVGElement>(styles.plane);
    const trail = q<SVGSVGElement>(styles.trail);
    const tpath = trail.querySelector("path")!;
    const segments = Math.max(1, Math.min(imgs.length, lines.length));
    const total = SEG * segments;

    // Real loading: fonts + every image/stylesheet on the page
    let ready = document.readyState === "complete";
    const onLoad = () => (ready = true);
    if (!ready) window.addEventListener("load", onLoad, { once: true });
    let fontsReady = false;
    document.fonts?.ready.then(() => (fontsReady = true)).catch(() => (fontsReady = true));

    let shown = -1;
    let finished = false;
    const show = (k: number) => {
      imgs.forEach((img, j) => img.classList.toggle(styles.on, j === k));
      const line = lines[k] ?? { big: "", hand: "" };
      gsap
        .timeline()
        .to([big, hand], { y: -14, opacity: 0, duration: 0.2, ease: "power2.in" })
        .add(() => {
          big.textContent = line.big;
          hand.textContent = line.hand;
        })
        .fromTo(big, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: "expo.out" })
        .fromTo(hand, { y: 18, opacity: 0, rotate: -9 }, { y: 0, opacity: 1, rotate: -4, duration: 0.75, ease: "expo.out" }, "<0.15");
      gsap.fromTo(frame, { rotate: k % 2 ? 3 : -3, scale: 0.95 }, { rotate: 0, scale: 1, duration: 0.5, ease: "expo.out" });
    };

    // Paper plane doing a lap, drawing its dotted trail behind it
    const W = window.innerWidth;
    const H = window.innerHeight;
    tpath.setAttribute(
      "d",
      `M${-80} ${H * 0.78} C ${W * 0.25} ${H * 0.95}, ${W * 0.3} ${H * 0.2}, ${W * 0.55} ${H * 0.3} S ${W * 0.9} ${H * 0.7}, ${W + 100} ${H * 0.12}`,
    );
    trail.setAttribute("viewBox", `0 0 ${W} ${H}`);
    gsap.fromTo(trail, { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: total + 0.2, ease: "power1.inOut" });
    gsap.to(plane, {
      duration: total + 0.2,
      ease: "power1.inOut",
      motionPath: { path: tpath, align: tpath, alignOrigin: [0.5, 0.5], autoRotate: true },
    });

    gsap.from(frame, { y: 40, opacity: 0, duration: 0.7, ease: "expo.out" });

    // Progress: timed, but waits at 92% until the page has really loaded
    const prog = { p: 0 };
    const tl = gsap.timeline({ onComplete: () => finish() });
    tl.to(prog, {
      p: 1,
      duration: total,
      ease: "none",
      onUpdate: () => {
        if (prog.p >= 0.92 && !(ready && fontsReady)) {
          tl.pause();
          const resume = window.setInterval(() => {
            if (ready && fontsReady) {
              window.clearInterval(resume);
              tl.resume();
            }
          }, 60);
          window.setTimeout(() => {
            ready = fontsReady = true; // never hold the visitor for long
          }, 4000);
        }
        const k = Math.min(segments - 1, Math.floor(prog.p * segments));
        if (k !== shown) {
          shown = k;
          show(k);
        }
        count.textContent = String(Math.round(prog.p * 100));
      },
    });

    const skip = q<HTMLButtonElement>(styles.skip);
    const onSkip = () => {
      ready = fontsReady = true;
      tl.progress(1);
    };
    skip.addEventListener("click", onSkip);

    function finish() {
      if (finished) return;
      finished = true;
      window.clearInterval(lock);
      const target = document.querySelector<HTMLElement>("[data-loader-target]");
      const visible = target && target.offsetParent !== null && target.getBoundingClientRect().width > 0;
      const fade = [`.${styles.line}`, `.${styles.count}`, `.${styles.meta}`, `.${styles.skip}`, `.${styles.plane}`, `.${styles.trail}`].map((s) =>
        el!.querySelector(s),
      );
      const out = gsap.timeline({
        onComplete: () => {
          window.__lenis?.start();
          setGone(true);
        },
      });
      out.to(fade, { opacity: 0, duration: 0.3 });
      if (visible && target) {
        // hand the frame over to the home page's phone card
        const a = frame.getBoundingClientRect();
        const b = target.getBoundingClientRect();
        out
          .to(`.${styles.bg}`, { clipPath: "inset(0 0 100% 0)", duration: 0.8, ease: "expo.inOut" }, 0.2)
          .to(
            frame,
            {
              x: b.left + b.width / 2 - (a.left + a.width / 2),
              y: b.top + b.height / 2 - (a.top + a.height / 2),
              scale: b.width / a.width,
              rotate: 4,
              duration: 0.95,
              ease: "expo.inOut",
            },
            0.2,
          )
          .add(() => markSiteLoaded(), "-=0.25")
          .to(frame, { opacity: 0, duration: 0.25 });
      } else {
        out
          .to(frame, { scale: 1.1, opacity: 0, duration: 0.4, ease: "power2.in" }, 0)
          .to(`.${styles.bg}`, { clipPath: "inset(0 0 100% 0)", duration: 0.8, ease: "expo.inOut" }, 0.2)
          .add(() => markSiteLoaded(), "-=0.35");
      }
    }

    return () => {
      window.clearInterval(lock);
      window.removeEventListener("load", onLoad);
      skip.removeEventListener("click", onSkip);
      tl.kill();
    };
    // run once per full page load
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (gone) return null;

  return (
    <div ref={root} className={styles.loader} aria-hidden="true" data-site-loader>
      <div className={`${styles.bg} crumple`} />
      <svg className={styles.trail}>
        <path d="" />
      </svg>
      <svg className={styles.plane} viewBox="0 0 60 40">
        <path d="M2 21 L58 3 L33 37 L27 25 Z" />
        <path d="M27 25 L58 3 M27 25 L22 33 L33 37" />
      </svg>
      <button type="button" className={styles.skip} tabIndex={-1}>
        Skip
      </button>
      <div className={styles.frame}>
        {shots.map((src, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={src} src={src} alt="" className={i === 0 ? styles.on : undefined} fetchPriority={i === 0 ? "high" : "auto"} />
        ))}
      </div>
      <div className={styles.line}>
        <p className={styles.big} />
        <p className={styles.hand} />
      </div>
      <div className={styles.meta}>
        {name}
        <br />
        {role}
      </div>
      <div className={styles.count}>
        <span>0</span>%
      </div>
    </div>
  );
}
