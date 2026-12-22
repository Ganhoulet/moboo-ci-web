// Lancer : node --test tests/espace-durees.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { devisQuery, regleAnnulation, toutEnLigne } from "../lib/espace-durees.ts";
import { fromTarif, uniteTarif } from "../lib/espace-types.ts";

const COURTE = { freeCancelHours: 24 }, MOIS = { freeCancelDays: 7, halfCancelPercent: 50 };

test("à l'heure ou au poste : tout en ligne ; sinon acompte", () => {
  assert.equal(toutEnLigne("heure", null), true);
  assert.equal(toutEnLigne("journee", 3), true);
  assert.equal(toutEnLigne("mois", null), false);
  assert.equal(toutEnLigne("journee", null), false);
});

test("annulation : 24 heures, 7 jours pour un mois, barème général sinon", () => {
  assert.match(regleAnnulation("heure", null, COURTE, MOIS), /100 % jusqu’à 24 heures/);
  assert.match(regleAnnulation("journee", 2, COURTE, MOIS), /24 heures/);
  assert.match(regleAnnulation("mois", 2, COURTE, MOIS), /7 jours avant le début, à 50 %/);
  assert.equal(regleAnnulation("journee", null, COURTE, MOIS), null);
});

test("prix « dès » : la journée d'abord, l'heure ou le mois seulement à défaut, avec leur unité", () => {
  const heure = { type: "heure", prix: 2000 }, mois = { type: "mois", prix: 90000 }, jour = { type: "journee", prix: 10000 };
  assert.equal(fromTarif([heure, mois, jour]), jour);
  assert.equal(fromTarif([mois, heure]), heure);
  assert.equal(uniteTarif(fromTarif([mois]).type), "/ mois");
  assert.equal(uniteTarif("journee"), undefined);
});

test("devis : seuls les réglages de la durée choisie sont envoyés", () => {
  const base = { date: "2027-01-12", jours: 3, personnes: 2, debut: "10:00", heures: 2, mois: 2 };
  assert.equal(devisQuery({ ...base, creneau: "heure" }), "date=2027-01-12&creneau=heure&jours=1&invites=2&debut=10%3A00&heures=2");
  assert.equal(devisQuery({ ...base, creneau: "mois" }), "date=2027-01-12&creneau=mois&jours=1&invites=2&mois=2");
  assert.equal(devisQuery({ ...base, creneau: "journee" }), "date=2027-01-12&creneau=journee&jours=3&invites=2");
});
