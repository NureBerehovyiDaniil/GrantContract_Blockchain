// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @title GrantContract
/// @notice Основний смарт-контракт системи управління грантами
/// @dev Спрощена, самодостатня версія без зовнішніх імпортів,
//      з власним onlyAdmin та подіями для ML-модуля.
contract GrantContract {
    // -----------------------
    // Структури та типи
    // -----------------------

    enum ApplicationStatus {
        Submitted,   // 0
        MLScored,    // 1
        Approved,    // 2
        Rejected     // 3
    }

    struct Application {
        uint256 id;
        address applicant;
        string metadataHash;      // посилання на off-chain дані (IPFS / JSON)
        uint256 mlScore;          // оцінка від ML-модуля
        ApplicationStatus status;
        uint256 createdAt;
        uint256 updatedAt;
    }

    struct Expert {
        string name;
        string email;
        bool isActive;
        uint256 votesCount;
        uint256 createdAt;
    }

    // -----------------------
    // Адмін та контроль доступу
    // -----------------------

    address public admin;

    modifier onlyAdmin() {
        require(msg.sender == admin, "GrantContract: only admin");
        _;
    }

    constructor() {
        // Адміном робимо того, хто задеплоїв контракт
        admin = msg.sender;
    }

    // -----------------------
    // Змінні стану
    // -----------------------

    uint256 public counter;                          // Лічильник заявок
    mapping(uint256 => Application) public applications; // ID → заявка

    mapping(address => Expert) public experts;       // Адреса експерта → інформація
    address[] private expertList;

    // -----------------------
    // Події
    // -----------------------

    event ApplicationSubmitted(
        uint256 indexed id,
        address indexed applicant,
        string metadataHash
    );

    // Подія-запит до ML-модуля (для звіту/логіки, опціонально)
    event MLScoreRequested(
        uint256 indexed id,
        address indexed applicant
    );

    event ApplicationStatusChanged(
        uint256 indexed id,
        ApplicationStatus previousStatus,
        ApplicationStatus newStatus
    );

    event MLScoreSet(
        uint256 indexed id,
        uint256 score
    );

    event ExpertRegistered(
        address indexed expert,
        string name,
        string email
    );

    event ExpertDeactivated(address indexed expert);

    event ExpertVoted(
        address indexed expert,
        uint256 indexed applicationId,
        bool decision
    );

    // -----------------------
    // ФУНКЦІЇ ДЛЯ ЗАЯВОК
    // -----------------------

    /// @notice Подати грантову заявку
    /// @param metadataHash посилання на деталі заявки (наприклад, IPFS CID)
    /// @return newId новий ID заявки
    function submitApplication(string calldata metadataHash)
        external
        returns (uint256 newId)
    {
        require(bytes(metadataHash).length > 0, "GrantContract: empty metadataHash");

        counter += 1;
        newId = counter;

        applications[newId] = Application({
            id: newId,
            applicant: msg.sender,
            metadataHash: metadataHash,
            mlScore: 0,
            status: ApplicationStatus.Submitted,
            createdAt: block.timestamp,
            updatedAt: block.timestamp
        });

        emit ApplicationSubmitted(newId, msg.sender, metadataHash);
        emit MLScoreRequested(newId, msg.sender);
    }

    /// @notice Виставити ML-score (адмін викликає після відповіді ML-модуля)
    /// @dev Викликається backend-ом від імені ADMIN_ADDRESS
        /// @notice Виставити ML-score (надпростий варіант для лабораторної)
    function setMLScore(uint256 applicationId, uint256 score)
        external
        onlyAdmin
    {
        // ⚠ Ніяких require — навіть якщо applicationId "дірок" немає,
        // mapping просто створить нову порожню заявку з цим id.
        applications[applicationId].mlScore = score;
    }


    /// @notice Голосування за заявку (approve / reject)
    /// @dev Для простоти голос надсилає admin, який збирає рішення експертів офчейн
    function vote(uint256 applicationId, bool decision)
        external
        onlyAdmin
    {
        require(
            applicationId > 0 && applicationId <= counter,
            "GrantContract: application not found"
        );

        Application storage app = applications[applicationId];

        // Типовий сценарій: голосування після ML-оцінки
        require(
            app.status == ApplicationStatus.MLScored
                || app.status == ApplicationStatus.Submitted,
            "GrantContract: invalid status for vote"
        );

        ApplicationStatus previous = app.status;

        if (decision) {
            app.status = ApplicationStatus.Approved;
        } else {
            app.status = ApplicationStatus.Rejected;
        }

        app.updatedAt = block.timestamp;

        // Оновити статистику admin як "експерта", якщо він зареєстрований
        Expert storage exp = experts[msg.sender];
        if (bytes(exp.name).length != 0) {
            exp.votesCount += 1;
        }

        emit ExpertVoted(msg.sender, applicationId, decision);
        emit ApplicationStatusChanged(applicationId, previous, app.status);
    }

    // -----------------------
    // ФУНКЦІЇ ДЛЯ ЕКСПЕРТІВ
    // -----------------------

    /// @notice Реєстрація / оновлення експерта
    function addExpert(address expertAddr, string calldata name, string calldata email)
        external
        onlyAdmin
    {
        require(expertAddr != address(0), "GrantContract: zero address");
        require(bytes(name).length > 0, "GrantContract: empty name");
        require(bytes(email).length > 0, "GrantContract: empty email");

        Expert storage e = experts[expertAddr];
        bool isNew = bytes(e.name).length == 0;

        e.name = name;
        e.email = email;
        e.isActive = true;

        if (isNew) {
            e.votesCount = 0;
            e.createdAt = block.timestamp;
            expertList.push(expertAddr);
        }

        emit ExpertRegistered(expertAddr, name, email);
    }

    /// @notice Деактивація експерта
    function deactivateExpert(address expertAddr)
        external
        onlyAdmin
    {
        Expert storage e = experts[expertAddr];
        require(bytes(e.name).length != 0, "GrantContract: expert not found");

        e.isActive = false;

        emit ExpertDeactivated(expertAddr);
    }

    /// @notice Отримати масив усіх адрес експертів
    function getExperts() external view returns (address[] memory) {
        return expertList;
    }

    // -----------------------
    // ДОДАТКОВІ VIEW-ФУНКЦІЇ
    // -----------------------

    /// @notice Перевірка, чи існує заявка
    function applicationExists(uint256 applicationId) external view returns (bool) {
        return applications[applicationId].id != 0;
    }
}
