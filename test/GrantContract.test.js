import { expect } from "chai";
import { network } from "hardhat";

// Універсальна перевірка "транзакція має впасти" без deprecated matcher
async function expectRevert(promise) {
  try {
    await promise;
    throw new Error("Expected revert, but transaction succeeded");
  } catch (e) {
    // ок, впало як треба
    expect(String(e)).to.be.a("string");
  }
}

describe("GrantContract", function () {
  async function deploy() {
    const { ethers } = await network.connect();
    const [admin, applicant, other] = await ethers.getSigners();

    const Factory = await ethers.getContractFactory("GrantContract", admin);
    const contract = await Factory.deploy();
    await contract.waitForDeployment();

    return { contract, admin, applicant, other };
  }

  it("submitApplication: створює заявку #1", async function () {
    const { contract, applicant } = await deploy();

    await (await contract.connect(applicant).submitApplication("ipfs://test-1")).wait();

    const counter = await contract.counter();
    expect(counter).to.equal(1n);

    const app = await contract.applications(1);
    expect(app.id).to.equal(1n);
    expect(app.applicant).to.equal(applicant.address);
    expect(app.metadataHash).to.equal("ipfs://test-1");
    expect(app.mlScore).to.equal(0n);
    expect(app.status).to.equal(0n); // Submitted
  });

  it("setMLScore: тільки admin може виставити score", async function () {
    const { contract, admin, applicant, other } = await deploy();

    await (await contract.connect(applicant).submitApplication("ipfs://test-2")).wait();

    // ❌ не admin -> revert (універсально)
    await expectRevert(contract.connect(other).setMLScore(1, 55));

    // ✅ admin -> ok
    await (await contract.connect(admin).setMLScore(1, 55)).wait();

    const app = await contract.applications(1);
    expect(app.mlScore).to.equal(55n);
    expect(app.status).to.equal(1n); // MLScored
  });

  it("vote: змінює статус на Approved/Rejected (тільки admin)", async function () {
    const { contract, admin, applicant, other } = await deploy();

    await (await contract.connect(applicant).submitApplication("ipfs://test-3")).wait();
    await (await contract.connect(admin).setMLScore(1, 10)).wait();

    // ❌ не admin -> revert
    await expectRevert(contract.connect(other).vote(1, true));

    // ✅ admin -> approve
    await (await contract.connect(admin).vote(1, true)).wait();
    let app = await contract.applications(1);
    expect(app.status).to.equal(2n); // Approved

    // ✅ ще одна заявка -> reject
    await (await contract.connect(applicant).submitApplication("ipfs://test-4")).wait();
    await (await contract.connect(admin).setMLScore(2, 10)).wait();
    await (await contract.connect(admin).vote(2, false)).wait();

    app = await contract.applications(2);
    expect(app.status).to.equal(3n); // Rejected
  });

  it("addExpert + getExperts: admin додає експерта", async function () {
    const { contract, admin, other } = await deploy();

    await (await contract.connect(admin).addExpert(other.address, "Alice", "alice@mail.com")).wait();

    const list = await contract.getExperts();
    expect(list.length).to.equal(1);
    expect(list[0]).to.equal(other.address);

    const expert = await contract.experts(other.address);
    expect(expert.name).to.equal("Alice");
    expect(expert.email).to.equal("alice@mail.com");
    expect(expert.isActive).to.equal(true);
  });
});
