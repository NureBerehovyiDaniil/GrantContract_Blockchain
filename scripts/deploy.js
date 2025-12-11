// scripts/deploy.js
import hre from "hardhat";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

// Hardhat 3: отримуємо ethers через network.connect()
const { ethers } = await hre.network.connect();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main() {
  console.log("========================================");
  console.log("🚀 Deploying GrantContract...");
  console.log("========================================");

  // 1. Беремо акаунт-деплойер
  const [deployer] = await ethers.getSigners();

  const balance = await ethers.provider.getBalance(deployer.address);
  console.log("Deployer address:", deployer.address);
  console.log("Deployer balance:", ethers.formatEther(balance), "ETH");

  // 2. Фабрика контракту + деплой
  const GrantContract = await ethers.getContractFactory("GrantContract", deployer);
  const grantContract = await GrantContract.deploy();

  const deployTx = grantContract.deploymentTransaction();
  if (deployTx) {
    console.log("📦 Deployment tx hash:", deployTx.hash);
  }

  await grantContract.waitForDeployment();

  const contractAddress = await grantContract.getAddress();
  console.log("✅ GrantContract deployed to:", contractAddress);

  // 3. Зберігаємо ABI для backend
  const artifact = await hre.artifacts.readArtifact("GrantContract");
  const abiDir = path.join(__dirname, "..", "backend", "abi");
  const abiPath = path.join(abiDir, "GrantContract.json");

  if (!fs.existsSync(abiDir)) {
    fs.mkdirSync(abiDir, { recursive: true });
  }

  fs.writeFileSync(abiPath, JSON.stringify(artifact.abi, null, 2), "utf-8");
  console.log("📝 ABI saved to:", abiPath);

  // 4. Зберігаємо адресу контракту окремо
  const deployedInfoPath = path.join(__dirname, "..", "deployed-address.json");
  fs.writeFileSync(
    deployedInfoPath,
    JSON.stringify(
      {
        contract: "GrantContract",
        address: contractAddress,
        // Hardhat 3 не завжди дає нормальне name, тому просто пишемо те, що запускали
        network: process.env.HARDHAT_NETWORK || "localhost",
        deployedAt: new Date().toISOString(),
      },
      null,
      2
    ),
    "utf-8"
  );
  console.log("📝 Deployed address saved to:", deployedInfoPath);

  console.log("========================================");
  console.log("🎉 Deployment finished successfully!");
  console.log("========================================");
}

main().catch((error) => {
  console.error("❌ Deployment error:", error);
  process.exitCode = 1;
});
