// test/MLIntegration.test.js
import { expect } from "chai";
import { ethers } from "hardhat";

describe("GrantContract ML Integration Flow", function () {
  let GrantContract;
  let grant;
  let admin;
  let applicant;

  const ApplicationStatus = {
    Submitted: 0,
    MLScored: 1,
    Approved: 2,
    Rejected: 3,
  };

  beforeEach(async function () {
    [admin, applicant] = await ethers.getSigners();

    GrantContract = await ethers.getContractFactory("GrantContract", admin);
    grant = await GrantContract.deploy();
    await grant.waitForDeployment();
  });

  // ... rest of tests same, just with import instead of require
});
