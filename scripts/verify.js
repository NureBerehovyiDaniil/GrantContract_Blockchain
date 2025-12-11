// scripts/verify.js
import hre from "hardhat";
import dotenv from "dotenv";

dotenv.config();

async function main() {
  const cliArgAddress = process.argv[2];
  const contractAddress = cliArgAddress || process.env.CONTRACT_ADDRESS;

  if (!contractAddress) {
    throw new Error(
      "Contract address not provided. " +
        "Set CONTRACT_ADDRESS in .env or pass as CLI arg: node scripts/verify.js 0x..."
    );
  }

  console.log("========================================");
  console.log("🔍 Verifying GrantContract...");
  console.log("Network:", hre.network.name);
  console.log("Contract address:", contractAddress);
  console.log("========================================");

  try {
    await hre.run("verify:verify", {
      address: contractAddress,
      constructorArguments: [],
    });

    console.log("✅ Verification successful!");
  } catch (err) {
    console.error("❌ Verification error:", err.message || err);
  }

  console.log("========================================");
}

main().catch((error) => {
  console.error("❌ Script error:", error);
  process.exitCode = 1;
});
