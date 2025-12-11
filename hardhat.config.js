// hardhat.config.js — ESM, Hardhat 3
import { defineConfig } from "hardhat/config";
import hardhatToolboxMochaEthers from "@nomicfoundation/hardhat-toolbox-mocha-ethers";

export default defineConfig({
  plugins: [hardhatToolboxMochaEthers],

  solidity: {
    version: "0.8.20",
  },

  // ⚠️ НІЯКОГО `hardhat` тут
  networks: {
    // Це HTTP-мережа для підключення до `npx hardhat node`
    localhost: {
      type: "http",
      url: "http://127.0.0.1:8545",
    },
  },
});
