import { describe, expect, it } from "vitest";
import { dictionaries, translate } from "../i18n";
import { TRANSLATION_KEYS } from "../keys";

describe("i18n-coverage", () => {
  it("semua kunci memiliki terjemahan non-kosong di ID dan EN", () => {
    for (const key of TRANSLATION_KEYS) {
      expect(dictionaries.id[key], `Missing ID key: ${key}`).toBeTruthy();
      expect(dictionaries.en[key], `Missing EN key: ${key}`).toBeTruthy();
    }
  });

  it("placeholder variabel konsisten di kedua bahasa", () => {
    const getVars = (str: string) => (str.match(/\{[a-zA-Z0-9_]+\}/g) ?? []).sort();
    for (const key of TRANSLATION_KEYS) {
      expect(getVars(dictionaries.en[key])).toEqual(getVars(dictionaries.id[key]));
    }
  });

  it("membedakan istilah keluar akun dan tinggalkan komunitas", () => {
    expect(translate("id", "auth.logout")).toBe("Keluar");
    expect(translate("id", "profile.communityLeave")).toBe("Tinggalkan");
    expect(translate("en", "auth.logout")).toBe("Sign Out");
    expect(translate("en", "profile.communityLeave")).toBe("Leave");
  });
});