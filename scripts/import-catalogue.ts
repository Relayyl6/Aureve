import { loadAndVerifyCatalogueSeeds } from "@/lib/db/import-library";

function main() {
  const { report } = loadAndVerifyCatalogueSeeds(process.cwd());
  console.log("Auréve Catalogue Verification Report");
  console.log("====================================");
  console.log(`Items: ${report.itemCount} across ${report.categoryCount} categories`);
  console.log(`Materials: ${report.materialCount} across ${report.materialGroupCount} groups`);
  console.log("Waves:", report.byWave);
  console.log("Reversibility:", report.byReversibility);
  console.log("Flags:", report.byFlag);
}

main();
