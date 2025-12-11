// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @title MLModuleInterface
/// @notice Інтерфейс для взаємодії з ML-модулем (концептуально)
interface MLModuleInterface {
    /// @notice Викликається для збереження ML-оцінки заявки
    /// @dev Реально реалізується в GrantContract
    function setMLScore(uint256 applicationId, uint256 score) external;

    /// @notice Подія-запит до ML-модуля (офчейн-сервіс може слухати цю подію)
    event MLScoreRequested(uint256 indexed applicationId, address indexed requester);
}
