// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @title AccessControl - простий контракт для зберігання admin-адреси
abstract contract AccessControl {
    address public admin;

    event AdminChanged(address indexed oldAdmin, address indexed newAdmin);

    modifier onlyAdmin() {
        require(msg.sender == admin, "AccessControl: only admin");
        _;
    }

    constructor() {
        admin = msg.sender;
    }

    function transferAdmin(address newAdmin) external onlyAdmin {
        require(newAdmin != address(0), "AccessControl: zero address");
        emit AdminChanged(admin, newAdmin);
        admin = newAdmin;
    }
}
