// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract PactRing {
    struct Ring {
        address creator;
        string pact;
        string category;
        uint256 maxMembers;
        uint256 signedCount;
        bool dissolved;
        uint256 createdAt;
    }

    Ring[] public rings;
    mapping(uint256 => mapping(address => bool)) public hasSigned;
    mapping(uint256 => address[]) public signers;
    mapping(address => uint256[]) private myRings;

    function createRing(string calldata pact, string calldata category, uint256 maxMembers) external returns (uint256) {
        require(maxMembers >= 2 && maxMembers <= 20, "2-20 members");
        uint256 id = rings.length;
        rings.push(Ring(msg.sender, pact, category, maxMembers, 1, false, block.timestamp));
        hasSigned[id][msg.sender] = true;
        signers[id].push(msg.sender);
        myRings[msg.sender].push(id);
        return id;
    }

    function sign(uint256 ringId) external {
        Ring storage r = rings[ringId];
        require(!r.dissolved, "Ring dissolved");
        require(!hasSigned[ringId][msg.sender], "Already signed");
        require(r.signedCount < r.maxMembers, "Ring full");
        hasSigned[ringId][msg.sender] = true;
        signers[ringId].push(msg.sender);
        r.signedCount++;
        myRings[msg.sender].push(ringId);
    }

    function dissolve(uint256 ringId) external {
        require(rings[ringId].creator == msg.sender, "Not creator");
        rings[ringId].dissolved = true;
    }

    function getSigners(uint256 ringId) external view returns (address[] memory) { return signers[ringId]; }
    function getRing(uint256 id) external view returns (Ring memory) { return rings[id]; }
    function getMyRings() external view returns (uint256[] memory) { return myRings[msg.sender]; }
    function totalRings() external view returns (uint256) { return rings.length; }
}
