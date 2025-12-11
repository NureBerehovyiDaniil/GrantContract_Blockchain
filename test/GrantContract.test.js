// test/GrantContract.test.js
import { expect } from "chai";
import { ethers } from "hardhat";

describe("GrantContract", function () {
  let GrantContract;
  let grant;
  let admin;
  let applicant;
  let expert;

  const ApplicationStatus = {
    Submitted: 0,
    MLScored: 1,
    Approved: 2,
    Rejected: 3,
  };

  beforeEach(async function () {
    [admin, applicant, expert] = await ethers.getSigners();

    GrantContract = await ethers.getContractFactory("GrantContract", admin);
    grant = await GrantContract.deploy();
    await grant.waitForDeployment();
  });

  it("should set admin correctly on deployment", async function () {
    const contractAdmin = await grant.admin();
    expect(contractAdmin).to.equal(admin.address);
  });

  it("should allow admin to transfer admin role", async function () {
    await grant.transferAdmin(expert.address);
    const newAdmin = await grant.admin();
    expect(newAdmin).to.equal(expert.address);
  });

  it("should revert transferAdmin from non-admin", async function () {
    await expect(
      grant.connect(applicant).transferAdmin(applicant.address)
    ).to.be.revertedWith("AccessControl: only admin");
  });

  // ... (rest of tests exactly as we wrote before, just without require)
});
