// backend/services/blockchainService.js
require("dotenv").config();
const { Web3 } = require("web3");   // ✅ web3 v4 CommonJS import
const fs = require("fs");
const path = require("path");

// ---------------------------
// ENV змінні
// ---------------------------
const RPC_URL = process.env.RPC_URL || "http://127.0.0.1:8545";
const CONTRACT_ADDRESS = process.env.CONTRACT_ADDRESS;
const ADMIN_ADDRESS = process.env.ADMIN_ADDRESS;
const ADMIN_PRIVATE_KEY = process.env.ADMIN_PRIVATE_KEY;

// Перевірка env
if (!RPC_URL || !CONTRACT_ADDRESS || !ADMIN_ADDRESS || !ADMIN_PRIVATE_KEY) {
  console.warn(
    "[blockchainService] WARNING: Some env vars are missing. Check backend/.env\n" +
      "Required: RPC_URL, CONTRACT_ADDRESS, ADMIN_ADDRESS, ADMIN_PRIVATE_KEY"
  );
}

// ---------------------------
// Ініціалізація Web3 v4
// ---------------------------

// В v4 достатньо передати URL напряму
const web3 = new Web3(RPC_URL);

// Додаємо admin-акаунт у web3 wallet
try {
  web3.eth.accounts.wallet.add(ADMIN_PRIVATE_KEY);
  web3.eth.defaultAccount = ADMIN_ADDRESS;
} catch (e) {
  console.warn("[blockchainService] WARNING: Failed to add admin account. Check ADMIN_PRIVATE_KEY");
}

// ---------------------------
// Завантаження ABI та контракту
// ---------------------------
const abiPath = path.join(__dirname, "..", "abi", "GrantContract.json");
const abi = JSON.parse(fs.readFileSync(abiPath, "utf-8"));

const contract = new web3.eth.Contract(abi, CONTRACT_ADDRESS);

// ---------------------------
// Сервісні функції
// ---------------------------

async function submitApplication(metadataHash) {
  const tx = contract.methods.submitApplication(metadataHash);
  const gas = await tx.estimateGas({ from: ADMIN_ADDRESS });

  const receipt = await tx.send({
    from: ADMIN_ADDRESS,
    gas,
  });

  return { txHash: receipt.transactionHash };
}

async function setMLScore(applicationId, mlScore) {
  const tx = contract.methods.setMLScore(applicationId, mlScore);
  const gas = await tx.estimateGas({ from: ADMIN_ADDRESS });

  const receipt = await tx.send({
    from: ADMIN_ADDRESS,
    gas,
  });

  return { txHash: receipt.transactionHash };
}

async function vote(applicationId, decision) {
  const tx = contract.methods.vote(applicationId, decision);
  const gas = await tx.estimateGas({ from: ADMIN_ADDRESS });

  const receipt = await tx.send({
    from: ADMIN_ADDRESS,
    gas,
  });

  return { txHash: receipt.transactionHash };
}

async function addExpert(expertAddress, name, email) {
  const tx = contract.methods.addExpert(expertAddress, name, email);
  const gas = await tx.estimateGas({ from: ADMIN_ADDRESS });

  const receipt = await tx.send({
    from: ADMIN_ADDRESS,
    gas,
  });

  return { txHash: receipt.transactionHash };
}

async function deactivateExpert(expertAddress) {
  const tx = contract.methods.deactivateExpert(expertAddress);
  const gas = await tx.estimateGas({ from: ADMIN_ADDRESS });

  const receipt = await tx.send({
    from: ADMIN_ADDRESS,
    gas,
  });

  return { txHash: receipt.transactionHash };
}

async function getApplicationById(id) {
  const data = await contract.methods.applications(id).call();

  return {
    id: Number(data.id),
    applicant: data.applicant,
    metadataHash: data.metadataHash,
    mlScore: Number(data.mlScore),
    status: Number(data.status),
    createdAt: Number(data.createdAt),
    updatedAt: Number(data.updatedAt),
  };
}

async function getAllApplications() {
  const counter = await contract.methods.counter().call();
  const total = Number(counter);

  const result = [];
  for (let i = 1; i <= total; i++) {
    const app = await getApplicationById(i);
    result.push(app);
  }
  return result;
}

async function getExpert(address) {
  const e = await contract.methods.experts(address).call();
  if (!e || !e.name) {
    return null;
  }

  return {
    address,
    name: e.name,
    email: e.email,
    isActive: e.isActive,
    votesCount: Number(e.votesCount),
    createdAt: Number(e.createdAt),
  };
}

async function getAllExperts() {
  const addresses = await contract.methods.getExperts().call();
  const experts = [];
  for (const addr of addresses) {
    const info = await getExpert(addr);
    if (info) {
      experts.push(info);
    }
  }
  return experts;
}

module.exports = {
  submitApplication,
  setMLScore,
  vote,
  addExpert,
  deactivateExpert,
  getApplicationById,
  getAllApplications,
  getExpert,
  getAllExperts,
};
