import { CABOODLES } from "@/lib/catalog/products";
import { buildModel, type EnclosureModel } from "@/lib/geometry/model";
import { layoutIssues } from "@/lib/geometry/placement";
import { SITE } from "./constraints";
import type { DesignConfig, Issue } from "./types";

export interface Validation {
  issues: Issue[];
  errors: Issue[];
  warnings: Issue[];
  infos: Issue[];
  /** True when there are no blocking errors. */
  valid: boolean;
}

const m = (mm: number) => `${(mm / 1000).toFixed(2)} m`;

export function validateDesign(config: DesignConfig, model: EnclosureModel = buildModel(config)): Validation {
  const issues: Issue[] = [];
  const d = model.dims;

  /* ---- structure ---- */
  if (config.kind === "backyard") {
    const drop = d.wallHeightMm - d.heightMm;
    const slope = drop / d.depthMm;
    if (slope > SITE.maxRoofSlope) {
      issues.push({
        code: "ROOF_TOO_STEEP",
        severity: "error",
        message: `The roof would drop ${m(drop)} over only ${m(d.depthMm)}. Increase the depth, lower the gutter height or raise the outer height.`,
      });
    } else if (slope > 0.4) {
      issues.push({
        code: "ROOF_STEEP",
        severity: "warning",
        message: "This roof pitch is steep. CATMAX would confirm what is achievable on site.",
      });
    }
  }

  if (model.door.heightMm < 1200) {
    issues.push({
      code: "DOOR_TOO_LOW",
      severity: "error",
      message: `The access opening would only be ${m(model.door.heightMm)} high at this position. Move it toward the taller side, or increase the height.`,
    });
  } else if (model.door.heightMm < 1800 && config.kind !== "caboodle") {
    issues.push({
      code: "DOOR_LOW",
      severity: "warning",
      message: `The access opening is ${m(model.door.heightMm)} high here. It will be a stooping entry.`,
    });
  }

  if (model.postCount > 2) {
    issues.push({
      code: "POSTS_ADDED",
      severity: "info",
      message: `${model.postCount} posts along the front keep spans under ${m(SITE.maxPostSpacingMm)} (demo assumption).`,
    });
  }

  /* ---- accessories ---- */
  issues.push(...layoutIssues(model, config.accessories));

  /* ---- context notes ---- */
  if (config.kind === "balcony") {
    issues.push({
      code: "STRATA",
      severity: "warning",
      message: "Balcony enclosures may need owners-corporation or council approval. This concept does not assess that.",
    });
  }
  if (config.kind === "caboodle" && config.variant === "super") {
    issues.push({
      code: "SUPER_LENGTH",
      severity: "info",
      message: `CATMAX publishes the Super-Caboodle length as “40000”. This demo models ${m(CABOODLES.super.lengthMm)}. Confirm with CATMAX.`,
    });
  }
  if (config.kind !== "caboodle") {
    issues.push({
      code: "CUSTOM_QUOTE",
      severity: "info",
      message: "Custom enclosures are individually quoted by CATMAX. Ranges here are demo limits, not engineering limits.",
    });
  }
  issues.push({
    code: "NO_APPROVAL",
    severity: "info",
    message: "This visualisation does not imply structural approval of any configuration.",
  });

  const errors = issues.filter((i) => i.severity === "error");
  const warnings = issues.filter((i) => i.severity === "warning");
  const infos = issues.filter((i) => i.severity === "info");
  return { issues, errors, warnings, infos, valid: errors.length === 0 };
}
