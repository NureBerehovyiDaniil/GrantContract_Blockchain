import { expect } from "chai";
import { network } from "hardhat";

const RUN = process.env.RUN_INTEGRATION === "1";
const ML_URL = process.env.ML_API_URL || "http://127.0.0.1:8000";

(RUN ? describe : describe.skip)("ML Integration (optional)", function () {
  this.timeout(60_000);

  it("ML /predict -> записує score у контракт", async function () {
    const { ethers } = await network.connect();
    const [admin, applicant] = await ethers.getSigners();

    const Factory = await ethers.getContractFactory("GrantContract", admin);
    const contract = await Factory.deploy();
    await contract.waitForDeployment();

    await (await contract.connect(applicant).submitApplication("ipfs://ml-test")).wait();

    const features = {
      budget: 100000,
      team_experience: 5,
      duration_months: 12,
      previous_grants: 2,
      field_score: 0.8,
      region_risk: 0.2,
    };

    const res = await fetch(`${ML_URL}/predict`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ features }),
    });

    expect(res.ok).to.equal(true);
    const data = await res.json();
    expect(data).to.have.property("score");

    // нормалізуємо в 0..100 як у бекенді
    const mlScore = Math.max(0, Math.min(100, Math.round(Number(data.score) * 100)));

    await (await contract.connect(admin).setMLScore(1, mlScore)).wait();

    const app = await contract.applications(1);
    expect(app.mlScore).to.equal(BigInt(mlScore));
    expect(app.status).to.equal(1n); // MLScored
  });
});
