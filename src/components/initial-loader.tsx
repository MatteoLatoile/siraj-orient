"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

export default function InitialLoader() {
  const [visible, setVisible] = useState(true);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const fade = setTimeout(() => setLeaving(true), 650);
    const hide = setTimeout(() => setVisible(false), 950);

    return () => {
      clearTimeout(fade);
      clearTimeout(hide);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      className={`initial-loader ${leaving ? "leaving" : ""}`}
      role="status"
      aria-label="Chargement"
    >
      <div className="initial-loader-content">
        <div className="loader-logo">
          <Image
            src="/logo.png"
            alt="Siraj Orient"
            width={72}
            height={72}
            priority
          />
        </div>

        <div className="loader-brand">
          SIRAJ <span>ORIENT</span>
        </div>

        <div className="loader-progress">
          <div />
        </div>
      </div>
    </div>
  );
}
