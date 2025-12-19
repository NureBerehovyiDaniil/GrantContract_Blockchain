// hardhat.config.js — Hardhat 3 (ESM)
import { defineConfig } from "hardhat/config";

import hardhatMocha from "@nomicfoundation/hardhat-mocha";
import hardhatEthers from "@nomicfoundation/hardhat-ethers";
import hardhatEthersChaiMatchers from "@nomicfoundation/hardhat-ethers-chai-matchers";

export default defineConfig({
  plugins: [hardhatMocha, hardhatEthers, hardhatEthersChaiMatchers],

  solidity: {
    version: "0.8.20",
  },

  // (опційно, але корисно явно)
  paths: {
    sources: "./contracts",
    tests: "./test",
    cache: "./cache",
    artifacts: "./artifacts",
  },

  networks: {
    // локальна in-memory мережа для тестів
    hardhat: {
      type: "edr-simulated",
    },

    // якщо хочеш інколи запускати скрипти через `--network localhost`
    localhost: {
      type: "http",
      url: "http://127.0.0.1:8545",
    },
  },

  test: {
    mocha: {
      timeout: 60_000,
    },
  },
});
