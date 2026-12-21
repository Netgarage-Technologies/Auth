import { productionConfigErrors } from "../src/production-config";

const errors = productionConfigErrors(process.env);
if (errors.length) {
  console.error("Auth production preflight failed:\n" + errors.map(error => `- ${error}`).join("\n"));
  process.exitCode = 1;
} else {
  console.log("Auth production configuration passed offline checks. Database grants/connectivity, DNS, email delivery and browser acceptance still require the hosting environment.");
}
