"use client";

import { useEffect, useMemo, useState } from "react";
import {
  geoMercator,
  geoPath,
  geoInterpolate
} from "d3-geo";

import { feature } from "topojson-client";
import type {
  Topology,
  GeometryCollection
} from "topojson-specification";

import type { LineString } from "geojson";

import atlas from "world-atlas/countries-110m.json";
import coordinates from "@/data/airport-coordinates.json";

import styles from "./flight-map.module.css";

type Props = {
  departureAirport: string;
  arrivalAirport: string;
  departureAt: string;
  arrivalAt: string;
};

type Position = [number, number];

const airports = coordinates as unknown as Record<
  string,
  Position
>;

const topology = atlas as unknown as Topology<{
  countries: GeometryCollection;
}>;

const countries = feature(
  topology,
  topology.objects.countries
);

const WIDTH = 900;
const HEIGHT = 450;

export default function FlightMap({
  departureAirport,
  arrivalAirport,
  departureAt,
  arrivalAt
}: Props) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());

    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => window.clearInterval(timer);
  }, []);

  const map = useMemo(() => {
    const start = airports[departureAirport.toUpperCase()];
    const end = airports[arrivalAirport.toUpperCase()];

    if (!start || !end) return null;

    const interpolate = geoInterpolate(start, end);

    const route: LineString = {
      type: "LineString",
      coordinates: Array.from(
        { length: 101 },
        (_, i) => interpolate(i / 100)
      )
    };

    const projection = geoMercator()
      .fitExtent(
        [[95, 65], [WIDTH - 95, HEIGHT - 65]],
        route
      )
      .clipExtent([[0, 0], [WIDTH, HEIGHT]]);

    const path = geoPath(projection);

    return {
      interpolate,
      projection,
      countriesPath: path(countries) || "",
      routePath: path(route) || "",
      start: projection(start) || [0, 0],
      end: projection(end) || [0, 0]
    };
  }, [departureAirport, arrivalAirport]);

  const departure = Date.parse(departureAt);
  const arrival = Date.parse(arrivalAt);

  const validTimes =
    Number.isFinite(departure) &&
    Number.isFinite(arrival) &&
    arrival > departure;

  if (!map) {
    return (
      <article className={styles.card}>
        <h2>Trajet du vol</h2>
        <p>Carte indisponible pour cet aeroport.</p>
      </article>
    );
  }

  const progress = validTimes && now !== null
    ? Math.max(
        0,
        Math.min(
          1,
          (now - departure) / (arrival - departure)
        )
      )
    : 0;

  const position = map.projection(
    map.interpolate(progress)
  ) || map.start;

  const before = map.projection(
    map.interpolate(Math.max(0, progress - 0.002))
  ) || position;

  const after = map.projection(
    map.interpolate(Math.min(1, progress + 0.002))
  ) || position;

  const angle = Math.atan2(
    after[1] - before[1],
    after[0] - before[0]
  ) * 180 / Math.PI;

  const label = !validTimes
    ? "Horaires indisponibles"
    : now === null
      ? "Chargement"
      : now < departure
        ? "Depart prevu"
        : now >= arrival
          ? "Heure d'arrivee prevue depassee"
          : "Vol estime en cours";

  return (
    <article className={styles.card}>

      <div className={styles.heading}>
        <div>
          <h2>Trajet du vol</h2>

          <p>
            {departureAirport} - {arrivalAirport}
          </p>
        </div>

        <span className={styles.badge}>
          Position estimee
        </span>
      </div>

      <div className={styles.map}>

        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          role="img"
          aria-label="Carte du trajet estime du vol"
        >
          <rect
            width={WIDTH}
            height={HEIGHT}
            fill="#e7eef7"
          />

          <path
            d={map.countriesPath}
            fill="#f9fbfd"
            stroke="#c5cfdd"
            strokeWidth="0.8"
          />

          <path
            d={map.routePath}
            fill="none"
            stroke="#1948c6"
            strokeWidth="2.2"
            strokeDasharray="7 7"
            strokeLinecap="round"
          />

          <circle
            cx={map.start[0]}
            cy={map.start[1]}
            r="7"
            fill="#1948c6"
            stroke="white"
            strokeWidth="3"
          />

          <circle
            cx={map.end[0]}
            cy={map.end[1]}
            r="7"
            fill="#1948c6"
            stroke="white"
            strokeWidth="3"
          />

          <text
            x={map.start[0]}
            y={map.start[1] + 27}
            textAnchor="middle"
            className={styles.airportLabel}
          >
            {departureAirport}
          </text>

          <text
            x={map.end[0]}
            y={map.end[1] - 17}
            textAnchor="middle"
            className={styles.airportLabel}
          >
            {arrivalAirport}
          </text>

          {validTimes && (
            <g
              transform={
                `translate(${position[0]} ${position[1]}) rotate(${angle})`
              }
            >
              <circle
                r="24"
                fill="#1948c6"
                opacity=".12"
              />

              <circle r="16" fill="#1948c6" />

              <path
                d="M 13 0 L 3 -2 L -2 -11 L -6 -11
                   L -3 -2 L -9 -2 L -12 -6 L -14 -6
                   L -12 0 L -14 6 L -12 6 L -9 2
                   L -3 2 L -6 11 L -2 11 L 3 2 Z"
                fill="white"
              />
            </g>
          )}

        </svg>

        <div className={styles.attribution}>
          Natural Earth - OurAirports
        </div>
      </div>

      <div className={styles.progressHeader}>
        <strong>{label}</strong>

        {validTimes && (
          <strong>{Math.round(progress * 100)} %</strong>
        )}
      </div>

      {validTimes && (
        <div className={styles.progress}>
          <div
            style={{ width: `${progress * 100}%` }}
          />
        </div>
      )}

      <p className={styles.notice}>
        Position calculee selon les horaires programmes.
        Il ne s'agit pas d'une localisation GPS.
      </p>

    </article>
  );
}