/*-- fah-01.js v44, 9/22/2025 11:35  --*/

import React, { useState, useEffect } from "react";
import "./fah-01.css";
import * as images from "./images";
import html2canvas from "html2canvas";
import tooltipsData from "./tooltips.json";

function Fah01() {
  // State management
  const [sel, setSel] = useState("htyp01");
  const [tweakSel, setTweakSel] = useState("ew");
  const [hands, setHands] = useState([[], [], [], []]);
  const [currentPBN, setCurrentPBN] = useState("");
  /* const [previousPBN, setPreviousPBN] = useState(""); */
  const [lastAttempts, setLastAttempts] = useState(0);
  const [showHcp, setShowHcp] = useState(false); // Initial state: visible
  const [activeVisibilityButton, setActiveVisibilityButton] = useState("sho_s"); // Tracks active visibility button
  const [activeTooltipId, setActiveTooltipId] = useState(null); // Tracks active tooltip ID, null = none

  const getTooltipContent = (tooltipId) => {
    const isNarrowPhone = window.innerWidth <= 430;
    const tooltip = tooltipsData[tooltipId];

    if (!tooltip) return null;

    if (isNarrowPhone && tooltip.contentShort) {
      return {
        title: tooltip.titleShort || tooltip.title,
        content: tooltip.contentShort,
      };
    }

    return {
      title: tooltip.title,
      content: tooltip.content,
    };
  };

  const handleTouchStart = (id) => {
    // Simple: just show the tooltip on touch start
    setActiveTooltipId(id);
  };

  const handleTouchEnd = () => {
    // Do nothing - let tooltip persist until user taps elsewhere
    // The existing handleClickOutside will handle hiding it
  };
  const preventContextMenu = (e) => {
    e.preventDefault();
  };

  // Visibility states for each of the 16 suit containers (true = visible)
  // at start: South only
  const [visibilities, setVisibilities] = useState({
    "spd-n": false,
    "hrt-n": false,
    "dmd-n": false,
    "clb-n": false,
    "spd-e": false,
    "hrt-e": false,
    "dmd-e": false,
    "clb-e": false,
    "spd-s": true,
    "hrt-s": true,
    "dmd-s": true,
    "clb-s": true,
    "spd-w": false,
    "hrt-w": false,
    "dmd-w": false,
    "clb-w": false,
  });

  // Tweak options
  // eslint-disable-next-line no-unused-vars
  const tweaks = [
    { id: "ew", name: "Freeze S, redeal E/W", img: images.rdl_ew },
    { id: "wne", name: "Freeze S, redeal W/N/E", img: images.rdl_wne },
    { id: "swapNW", name: "Swap West & North", img: images.swp_nw },
    { id: "swapNE", name: "Swap North & East", img: images.swp_ne },
  ];

  // Visibility buttons configuration
  const visibilityButtons = [
    {
      id: "sho_all",
      name: "Show all hands",
      activeImg: images.sho_all_a,
      idleImg: images.sho_all_i,
      hands: ["n", "e", "s", "w"],
    },
    {
      id: "sho_ns",
      name: "Show North-South",
      activeImg: images.sho_ns_a,
      idleImg: images.sho_ns_i,
      hands: ["n", "s"],
    },
    {
      id: "sho_ew",
      name: "Show East-West",
      activeImg: images.sho_ew_a,
      idleImg: images.sho_ew_i,
      hands: ["e", "w"],
    },
    {
      id: "sho_s",
      name: "Show South",
      activeImg: images.sho_s_a,
      idleImg: images.sho_s_i,
      hands: ["s"],
    },
    {
      id: "sho_w",
      name: "Show West",
      activeImg: images.sho_w_a,
      idleImg: images.sho_w_i,
      hands: ["w"],
    },
    {
      id: "sho_n",
      name: "Show North",
      activeImg: images.sho_n_a,
      idleImg: images.sho_n_i,
      hands: ["n"],
    },
    {
      id: "sho_e",
      name: "Show East",
      activeImg: images.sho_e_a,
      idleImg: images.sho_e_i,
      hands: ["e"],
    },
  ];

  // Core algorithms
  function deck() {
    const s = ["H", "D", "C", "S"];
    const r = ["2", "3", "4", "5", "6", "7", "8", "9", "T", "J", "Q", "K", "A"];
    return s.flatMap((s) => r.map((r) => `${r}${s}`));
  }

  function shfl(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function hcpCalc(hand) {
    if (!hand || !Array.isArray(hand)) return 0;
    const pts = { A: 4, K: 3, Q: 2, J: 1 };
    return hand.reduce((sum, card) => sum + (pts[card.slice(0, -1)] || 0), 0);
  }

  function getSuitCounts(hand) {
    if (!hand || !Array.isArray(hand)) return [0, 0, 0, 0];
    const counts = { S: 0, H: 0, D: 0, C: 0 };
    hand.forEach((card) => counts[card.slice(-1)]++);
    return Object.values(counts).sort((a, b) => b - a);
  }

  function suitHcp(hand, suit) {
    if (!hand || !Array.isArray(hand)) return 0;
    const pts = { A: 4, K: 3, Q: 2, J: 1 };
    return hand
      .filter((card) => card.slice(-1) === suit)
      .reduce((sum, card) => sum + (pts[card.slice(0, -1)] || 0), 0);
  }

  function generateRandomDeal() {
    const shuffled = shfl(deck());
    return [
      shuffled.slice(0, 13), // North
      shuffled.slice(13, 26), // East
      shuffled.slice(26, 39), // South
      shuffled.slice(39, 52), // West
    ];
  }

  // MiniPBN generation (67 chars: 4 hands x 16 chars + 3 spaces)
  function generateMiniPBN(hands) {
    const suits = ["S", "H", "D", "C"];
    const rankOrder = "AKQJT98765432";
    const pbnHands = hands.map((hand) => {
      const cardsBySuit = { S: [], H: [], D: [], C: [] };
      hand.forEach((card) => {
        const rank = card.slice(0, -1) === "10" ? "T" : card.slice(0, -1);
        cardsBySuit[card.slice(-1)].push(rank);
      });
      const suitStr = suits
        .map((suit) =>
          cardsBySuit[suit]
            .sort((a, b) => rankOrder.indexOf(a) - rankOrder.indexOf(b))
            .join("")
        )
        .join(".");
      // Ensure exactly 16 chars (13 cards + 3 dots)
      const padded = suitStr.padEnd(16, ".");
      return padded;
    });
    const pbn = pbnHands.join(" ");
    console.log(`miniPBN length: ${pbn.length}`); // Verify 67 chars
    return pbn;
  }

  // Update PBN state
  function updatePBN(hands) {
    const newPBN = generateMiniPBN(hands);
    if (newPBN.length !== 67) {
      console.error(`Invalid miniPBN length: ${newPBN.length}, expected 67`);
    }
    /* setPreviousPBN(currentPBN); */
    setCurrentPBN(newPBN);
  }

  // Check if South's suits are hidden
  function isSouthHidden() {
    return (
      !visibilities["spd-s"] ||
      !visibilities["hrt-s"] ||
      !visibilities["dmd-s"] ||
      !visibilities["clb-s"]
    );
  }

  // Set all suits to hidden
  function setAllSuitsHidden() {
    const newVis = {};
    ["n", "e", "s", "w"].forEach((dir) => {
      ["spd", "hrt", "dmd", "clb"].forEach((suit) => {
        newVis[`${suit}-${dir}`] = false;
      });
    });
    setVisibilities(newVis);
  }

  // Set all suits to visible
  function setAllSuitsVisible() {
    const newVis = {};
    ["n", "e", "s", "w"].forEach((dir) => {
      ["spd", "hrt", "dmd", "clb"].forEach((suit) => {
        newVis[`${suit}-${dir}`] = true;
      });
    });
    setVisibilities(newVis);
    setActiveVisibilityButton("sho_all");
  }

  // Check if a hand is visible
  function isHandVisible(dir) {
    return (
      visibilities[`spd-${dir}`] &&
      visibilities[`hrt-${dir}`] &&
      visibilities[`dmd-${dir}`] &&
      visibilities[`clb-${dir}`]
    );
  }

  // Set specific hands to hidden
  function setHandsHidden(handIndices) {
    const newVis = { ...visibilities };
    const directionMap = { 0: "n", 1: "e", 2: "s", 3: "w" };
    handIndices.forEach((handIdx) => {
      const dir = directionMap[handIdx];
      ["spd", "hrt", "dmd", "clb"].forEach((suit) => {
        newVis[`${suit}-${dir}`] = false;
      });
    });
    setVisibilities(newVis);
  }

  // Set specific hands to visible
  function setHandsVisible(handIndices) {
    const newVis = { ...visibilities };
    const directionMap = { 0: "n", 1: "e", 2: "s", 3: "w" };
    handIndices.forEach((handIdx) => {
      const dir = directionMap[handIdx];
      ["spd", "hrt", "dmd", "clb"].forEach((suit) => {
        newVis[`${suit}-${dir}`] = true;
      });
    });
    setVisibilities(newVis);
  }

  // Tweak deal
  function tweakDeal(tweakId) {
    setTweakSel(tweakId); // Ensure tweak selection is updated

    const newHands = [...hands];
    let affectedHands = [];

    if (tweakId === "ew") {
      affectedHands = [1, 3]; // East, West
      const remainingCards = shfl(
        deck().filter(
          (card) => !hands[0].includes(card) && !hands[2].includes(card)
        )
      );
      newHands[1] = remainingCards.slice(0, 13); // East
      newHands[3] = remainingCards.slice(13, 26); // West
    } else if (tweakId === "wne") {
      affectedHands = [0, 1, 3]; // North, East, West
      const remainingCards = shfl(
        deck().filter((card) => !hands[2].includes(card))
      );
      newHands[0] = remainingCards.slice(0, 13); // North
      newHands[1] = remainingCards.slice(13, 26); // East
      newHands[3] = remainingCards.slice(26, 39); // West
    } else if (tweakId === "swapNW") {
      [newHands[0], newHands[3]] = [newHands[3], newHands[0]];
      affectedHands = [0, 3]; // North and West swapped
    } else if (tweakId === "swapNE") {
      [newHands[0], newHands[1]] = [newHands[1], newHands[0]];
      affectedHands = [0, 1]; // North and East swapped
    }

    // Filter affected hands that are currently visible
    const visibleAffectedHands = affectedHands.filter((handIdx) =>
      isHandVisible(["n", "e", "s", "w"][handIdx])
    );

    // If South is hidden, flash all hidden then show all
    if (isSouthHidden()) {
      setAllSuitsHidden();
      setTimeout(() => {
        setHands(newHands);
        setAllSuitsVisible();
        updatePBN(newHands);
      }, 500);
    } else {
      // Flash only visible affected hands off for 500ms, then restore
      if (visibleAffectedHands.length > 0) {
        setHandsHidden(visibleAffectedHands);
        setTimeout(() => {
          setHands(newHands);
          setHandsVisible(visibleAffectedHands);
          updatePBN(newHands);
        }, 500);
      } else {
        // If no visible affected hands, update hands immediately
        setHands(newHands);
        updatePBN(newHands);
      }
    }
  }

  // Hand type patterns
  const pats = [
    {
      id: "htyp01",
      name: "Partscore hand",
      chk: (hands) => {
        // Check that ALL four hands meet the criteria
        return hands.every((hand) => {
          const hcpTotal = hcpCalc(hand);
          const c = { H: 0, D: 0, C: 0, S: 0 };
          hand.forEach((card) => c[card.slice(-1)]++);
          const hasAllSuits = Object.values(c).every((count) => count >= 1);
          return hcpTotal >= 7 && hcpTotal <= 14 && hasAllSuits;
        });
      },
    },
    {
      id: "htyp02",
      name: "Should I open?",
      chk: (hand) => {
        const hcpTotal = hcpCalc(hand);
        const c = { H: 0, D: 0, C: 0, S: 0 };
        hand.forEach((card) => c[card.slice(-1)]++);
        const hasFiveCardSuit = Object.values(c).some((count) => count >= 5);
        return (
          (hcpTotal >= 10 && hcpTotal <= 13) ||
          (hcpTotal >= 10 && hcpTotal <= 12 && hasFiveCardSuit)
        );
      },
    },
    {
      id: "htyp03",
      name: "Game? or not?",
      chk: (hands) => {
        const hcpValues = hands
          .map((hand, idx) => ({ hcp: hcpCalc(hand), idx }))
          .sort((a, b) => b.hcp - a.hcp);
        return (
          hcpValues.length >= 2 &&
          hcpValues[0].hcp >= 12 &&
          hcpValues[0].hcp <= 15 &&
          hcpValues[1].hcp >= 11 &&
          hcpValues[1].hcp <= 15
        );
      },
    },
    {
      id: "htyp04",
      name: "Slam? or not?",
      chk: (hands) => {
        const hcpValues = hands
          .map((hand, idx) => ({ hcp: hcpCalc(hand), idx }))
          .sort((a, b) => b.hcp - a.hcp);
        return (
          hcpValues.length >= 2 &&
          hcpValues[0].hcp >= 14 &&
          hcpValues[0].hcp <= 20 &&
          hcpValues[1].hcp >= 13 &&
          hcpValues[1].hcp <= 15
        );
      },
    },
    {
      id: "htyp05",
      name: "Should I preempt?",
      chk: (hand) => {
        const hcpTotal = hcpCalc(hand);
        const counts = { S: 0, H: 0, D: 0, C: 0 };
        hand.forEach((card) => counts[card.slice(-1)]++);
        const maxSuit = Object.keys(counts).reduce((a, b) =>
          counts[a] > counts[b] ? a : b
        );
        const maxSuitCount = counts[maxSuit];
        const maxSuitHcp = suitHcp(hand, maxSuit);
        return (
          hcpTotal >= 5 &&
          hcpTotal <= 10 &&
          maxSuitCount >= 6 &&
          maxSuitHcp >= 4
        );
      },
    },
    {
      id: "htyp06",
      name: "Blockbuster!",
      chk: (hand) => hcpCalc(hand) >= 22,
    },
    {
      id: "htyp07",
      name: "1-suited hand",
      chk: (hand) => {
        const hcpTotal = hcpCalc(hand);
        const suitCounts = getSuitCounts(hand);
        return (
          (hcpTotal >= 10 && suitCounts[0] === 6 && suitCounts[1] === 3) ||
          (hcpTotal >= 9 && suitCounts[0] === 7 && suitCounts[1] <= 3)
        );
      },
    },
    {
      id: "htyp08",
      name: "2-suited hand",
      chk: (hand) => {
        const hcpTotal = hcpCalc(hand);
        const suitCounts = getSuitCounts(hand);
        return (
          hcpTotal >= 10 &&
          ((suitCounts[0] === 5 && suitCounts[1] === 5) ||
            (suitCounts[0] === 6 && suitCounts[1] === 4) ||
            (suitCounts[0] === 6 && suitCounts[1] === 5) ||
            (suitCounts[0] === 7 && suitCounts[1] === 4))
        );
      },
    },
    {
      id: "htyp09",
      name: "Balanced, 15-19",
      chk: (hand) => {
        const hcpTotal = hcpCalc(hand);
        const suitCounts = getSuitCounts(hand);
        return (
          hcpTotal >= 15 &&
          hcpTotal <= 19 &&
          ((suitCounts[0] === 4 &&
            suitCounts[1] === 4 &&
            suitCounts[2] === 3 &&
            suitCounts[3] === 2) ||
            (suitCounts[0] === 4 &&
              suitCounts[1] === 3 &&
              suitCounts[2] === 3 &&
              suitCounts[3] === 3) ||
            (suitCounts[0] === 5 &&
              suitCounts[1] === 3 &&
              suitCounts[2] === 3 &&
              suitCounts[3] === 2))
        );
      },
    },
    {
      id: "htyp10",
      name: "Balanced, 20+",
      chk: (hand) => {
        const hcpTotal = hcpCalc(hand);
        const suitCounts = getSuitCounts(hand);
        return (
          hcpTotal >= 20 &&
          ((suitCounts[0] === 4 &&
            suitCounts[1] === 4 &&
            suitCounts[2] === 3 &&
            suitCounts[3] === 2) ||
            (suitCounts[0] === 4 &&
              suitCounts[1] === 3 &&
              suitCounts[2] === 3 &&
              suitCounts[3] === 3) ||
            (suitCounts[0] === 5 &&
              suitCounts[1] === 3 &&
              suitCounts[2] === 3 &&
              suitCounts[3] === 2))
        );
      },
    },
    {
      id: "htyp11",
      name: "16+, any shape",
      chk: (hand) => hcpCalc(hand) >= 16,
    },
    {
      id: "htyp12",
      name: "Strong, unbalanced",
      chk: (hand) => {
        const hcpTotal = hcpCalc(hand);
        const suitCounts = getSuitCounts(hand);
        return (
          (hcpTotal >= 17 &&
            ((suitCounts[0] === 5 && suitCounts[1] === 5) ||
              (suitCounts[0] === 6 && suitCounts[1] === 4))) ||
          (hcpTotal >= 14 &&
            ((suitCounts[0] === 6 && suitCounts[1] === 5) ||
              (suitCounts[0] === 7 && suitCounts[1] === 4))) ||
          (hcpTotal >= 11 &&
            ((suitCounts[0] === 8 && suitCounts[1] === 1) ||
              (suitCounts[0] === 8 && suitCounts[1] === 0)))
        );
      },
    },
    {
      id: "htyp13",
      name: "Hercules 1-suiter",
      chk: (hand) => {
        const hcpTotal = hcpCalc(hand);
        const counts = { S: 0, H: 0, D: 0, C: 0 };
        hand.forEach((card) => counts[card.slice(-1)]++);
        const suitCounts = Object.values(counts).sort((a, b) => b - a);
        const maxSuit = Object.keys(counts).reduce((a, b) =>
          counts[a] > counts[b] ? a : b
        );
        const maxSuitCount = counts[maxSuit];
        const maxSuitHcp = suitHcp(hand, maxSuit);
        return (
          ((hcpTotal >= 15 && maxSuitCount === 7 && maxSuitHcp >= 4) ||
            (hcpTotal >= 13 && maxSuitCount === 8 && maxSuitHcp >= 5)) &&
          suitCounts[1] <= 3
        );
      },
    },
    {
      id: "htyp14",
      name: "Sorry, partner...",
      chk: (hand) => {
        const hcpTotal = hcpCalc(hand);
        return hcpTotal >= 4 && hcpTotal <= 5;
      },
    },
    {
      id: "htyp15",
      name: "Yarborough",
      chk: (hand) => {
        const hcpTotal = hcpCalc(hand);
        const noHighCards = hand.every((card) => {
          const rank = card.slice(0, -1);
          return !["T", "J", "Q", "K", "A"].includes(rank);
        });
        return hcpTotal === 0 && noHighCards;
      },
    },
    {
      id: "htyp16",
      name: "Surprise me!",
      chk: (hands) => {
        const hcpValues = hands.map((hand) => hcpCalc(hand));
        return hcpValues.some((hcp) => hcp >= 14);
      },
    },
  ];

  // Find match
  function findMatch(handType) {
    const MAX_ATTEMPTS = 10000; // Set your desired maximum here
    console.log("Finding match for:", handType);
    setSel(handType);
    const pattern = pats.find((p) => p.id === handType);

    // Compute hands before setTimeout
    let finalHands = null;
    let found = false;
    let attempts = 0;

    if (!pattern) {
      console.log("Pattern not implemented, generating random deal");
      finalHands = generateRandomDeal();
      found = true;
    } else {
      while (!found && attempts < MAX_ATTEMPTS) {
        const testHands = generateRandomDeal();
        if (["htyp03", "htyp04"].includes(handType)) {
          const hcpValues = testHands
            .map((hand, idx) => ({ hcp: hcpCalc(hand), idx }))
            .sort((a, b) => b.hcp - a.hcp);
          if (pattern.chk(testHands)) {
            const southRange =
              handType === "htyp03"
                ? { min: 12, max: 15 }
                : { min: 14, max: 20 };
            const northRange =
              handType === "htyp03"
                ? { min: 11, max: 15 }
                : { min: 13, max: 15 };
            const southIndex = hcpValues.find(
              (h) => h.hcp >= southRange.min && h.hcp <= southRange.max
            )?.idx;
            let northIndex = hcpValues.find(
              (h) =>
                h.hcp >= northRange.min &&
                h.hcp <= northRange.max &&
                h.idx !== southIndex
            )?.idx;
            if (southIndex !== undefined) {
              if (southIndex !== 2) {
                [testHands[2], testHands[southIndex]] = [
                  testHands[southIndex],
                  testHands[2],
                ];
                northIndex = northIndex === 2 ? southIndex : northIndex;
              }
              if (northIndex !== undefined && northIndex !== 0) {
                [testHands[0], testHands[northIndex]] = [
                  testHands[northIndex],
                  testHands[0],
                ];
              }
              const southHcp = hcpCalc(testHands[2]);
              const northHcp = hcpCalc(testHands[0]);
              if (
                southHcp >= southRange.min &&
                southHcp <= southRange.max &&
                (northIndex === -1 ||
                  (northHcp >= northRange.min && northHcp <= northRange.max))
              ) {
                finalHands = testHands;
                found = true;
                console.log(
                  `Found ${handType} after ${
                    attempts + 1
                  } attempts, South HCP: ${southHcp}, North HCP: ${northHcp}`,
                  `miniPBN: ${generateMiniPBN(testHands)}`
                );
                setLastAttempts(attempts + 1);
              }
            }
          }
        } else if (handType === "htyp16" || handType === "htyp01") {
          if (pattern.chk(testHands)) {
            finalHands = testHands;
            found = true;
            const hcpValues = testHands.map((hand) => hcpCalc(hand));
            console.log(
              `Found ${handType} after ${
                attempts + 1
              } attempts, HCPs: ${hcpValues}`,
              `miniPBN: ${generateMiniPBN(testHands)}`
            );
            setLastAttempts(attempts + 1);
          }
        } else {
          const southIndex = testHands.findIndex((hand) => pattern.chk(hand));
          if (southIndex !== -1) {
            if (southIndex !== 2) {
              [testHands[2], testHands[southIndex]] = [
                testHands[southIndex],
                testHands[2],
              ];
            }
            finalHands = testHands;
            found = true;
            console.log(
              `Found ${handType} after ${
                attempts + 1
              } attempts, South HCP: ${hcpCalc(
                testHands[2]
              )}, North HCP: ${hcpCalc(testHands[0])}`,
              `miniPBN: ${generateMiniPBN(testHands)}`
            );
            setLastAttempts(attempts + 1);
          }
        }
        attempts++;
        if (attempts % 1000 === 0) {
          console.log(
            `Attempt ${attempts} for ${handType}, still searching...`
          );
        }
      }
      if (!found) {
        console.log(
          `Could not find ${handType} after ${MAX_ATTEMPTS} attempts, using random deal`
        );
        finalHands = generateRandomDeal();
        found = true;
      }
    }

    // Apply visibility flash and set hands
    if (isSouthHidden()) {
      setAllSuitsHidden();
      setTimeout(() => {
        setHands(finalHands);
        setAllSuitsVisible();
        updatePBN(finalHands);
      }, 500);
    } else {
      const originalVisibilities = { ...visibilities };
      const visibleContainers = Object.keys(originalVisibilities).filter(
        (key) => originalVisibilities[key]
      );
      if (visibleContainers.length > 0) {
        const newVis = { ...visibilities };
        visibleContainers.forEach((key) => {
          newVis[key] = false;
        });
        setVisibilities(newVis);
      }
      setTimeout(() => {
        setHands(finalHands);
        setVisibilities(originalVisibilities);
        updatePBN(finalHands);
      }, 500);
    }
  }

  // Click handlers
  function handleHandTypeClick(handType) {
    findMatch(handType);
  }

  function handleTweakClick(tweakId) {
    tweakDeal(tweakId);
  }

  function handleHcpToggle() {
    setShowHcp(!showHcp);
  }

  // Visibility button click handler
  function handleVisibilityClick(buttonId) {
    setActiveVisibilityButton(buttonId);
    const button = visibilityButtons.find((b) => b.id === buttonId);
    const newVis = {};
    ["n", "e", "s", "w"].forEach((dir) => {
      ["spd", "hrt", "dmd", "clb"].forEach((suit) => {
        newVis[`${suit}-${dir}`] = button.hands.includes(dir);
      });
    });
    setVisibilities(newVis);
  }

  // Display function
  function displaySuit(hand, suitIndex) {
    if (!hand || hand.length === 0) return "-";
    const suits = ["S", "H", "D", "C"];
    const targetSuit = suits[suitIndex];
    const rankOrder = "AKQJT98765432";
    const cardsInSuit = hand
      .filter((card) => card.slice(-1) === targetSuit)
      .map((card) => (card.slice(0, -1) === "T" ? "10" : card.slice(0, -1)))
      .sort(
        (a, b) =>
          rankOrder.indexOf(a === "10" ? "T" : a) -
          rankOrder.indexOf(b === "10" ? "T" : b)
      );
    return cardsInSuit.length > 0 ? cardsInSuit.join(" ") : "-";
  }

  // Screenshot function
  async function handleScreenshot() {
    try {
      const box1Element = document.querySelector(".box1");
      const sshotArea = document.querySelector(".sshot-area");

      if (!box1Element || !sshotArea) {
        console.error("Required elements not found");
        return;
      }

      // Get the dimensions and position of the screenshot area relative to box1
      const box1Rect = box1Element.getBoundingClientRect();
      const sshotRect = sshotArea.getBoundingClientRect();

      const canvas = await html2canvas(box1Element, {
        backgroundColor: "#f8f8f8",
        scale: 2,
        useCORS: true,
        allowTaint: false,
        x: sshotRect.left - box1Rect.left,
        y: sshotRect.top - box1Rect.top,
        width: sshotRect.width,
        height: sshotRect.height,
      });

      // Convert to blob and download
      canvas.toBlob(
        (blob) => {
          const url = URL.createObjectURL(blob);
          const link = document.createElement("a");
          link.download = `bridge-hand-${new Date()
            .toISOString()
            .slice(0, 10)}.png`;
          link.href = url;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          URL.revokeObjectURL(url);
        },
        "image/png",
        1.0
      );
    } catch (error) {
      console.error("Screenshot failed:", error);
    }
  }

  const handleTooltipEnter = (id) => {
    setActiveTooltipId(id);
  };

  const handleTooltipLeave = () => {
    setActiveTooltipId(null);
  };

  // Close on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (activeTooltipId && !e.target.closest("[data-tooltip]")) {
        setActiveTooltipId(null);
      }
    };
    if (activeTooltipId) {
      document.addEventListener("click", handleClickOutside);
      return () => document.removeEventListener("click", handleClickOutside);
    }
  }, [activeTooltipId]);

  // Initialize with random deal and show South hand
  useEffect(() => {
    findMatch("htyp01");
    // Set South-only visibility after findMatch completes its animation
    setTimeout(() => {
      setVisibilities({
        "spd-n": false,
        "hrt-n": false,
        "dmd-n": false,
        "clb-n": false,
        "spd-e": false,
        "hrt-e": false,
        "dmd-e": false,
        "clb-e": false,
        "spd-s": true,
        "hrt-s": true,
        "dmd-s": true,
        "clb-s": true,
        "spd-w": false,
        "hrt-w": false,
        "dmd-w": false,
        "clb-w": false,
      });
      setActiveVisibilityButton("sho_s");
    }, 600); // Wait slightly longer than findMatch's 500ms timeout
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const handleContextMenu = (e) => {
      e.preventDefault();
      e.stopPropagation();
      return false;
    };

    document.addEventListener("contextmenu", handleContextMenu, {
      passive: false,
    });

    const handleTouchStart = (e) => {
      if (e.target.closest("[data-tooltip]")) {
        return;
      }
      if (e.touches.length === 1) {
        e.target.style.webkitTouchCallout = "none";
        e.target.style.webkitUserSelect = "none";
      }
    };

    document.addEventListener("touchstart", handleTouchStart, {
      passive: true,
    });

    return () => {
      document.removeEventListener("contextmenu", handleContextMenu);
      document.removeEventListener("touchstart", handleTouchStart);
    };
  }, []);

  return (
    <div className="app-container">
      <div className="box1">
        <div
          className="bx-q1 anybox"
          data-tooltip="true"
          onMouseEnter={() => handleTooltipEnter("tta-02")}
          onMouseLeave={handleTooltipLeave}
          onTouchStart={() => handleTouchStart("tta-02")}
          onTouchEnd={handleTouchEnd}
        >
          <img src={images.DB1} alt="alt" onContextMenu={preventContextMenu} />
        </div>
        <div className="bx-a10 anybox">
          <img
            src={images.h_west}
            alt="alt"
            onContextMenu={preventContextMenu}
          />
          <span
            className="hcp-display"
            style={{ color: showHcp ? "#666666" : "#f8f8f8" }}
          >
            ({hands[3] && hands[3].length > 0 ? hcpCalc(hands[3]) : 0})
          </span>
        </div>
        <div className="bx-a11 anybox">
          <img
            src={images.s_symbols}
            alt="alt"
            onContextMenu={preventContextMenu}
          />
        </div>
        <div className="bx-d4 anybox">
          <img
            src={images.h_north}
            alt="alt"
            onContextMenu={preventContextMenu}
          />
          <span
            className="hcp-display"
            style={{ color: showHcp ? "#666666" : "#f8f8f8" }}
          >
            ({hands[0] && hands[0].length > 0 ? hcpCalc(hands[0]) : 0})
          </span>
        </div>
        <div className="bx-d5 anybox">
          <img
            src={images.s_symbols}
            alt="alt"
            onContextMenu={preventContextMenu}
          />
        </div>
        <div className="bx-h10 anybox">
          <img
            src={images.h_east}
            alt="alt"
            onContextMenu={preventContextMenu}
          />
          <span
            className="hcp-display"
            style={{ color: showHcp ? "#666666" : "#f8f8f8" }}
          >
            ({hands[1] && hands[1].length > 0 ? hcpCalc(hands[1]) : 0})
          </span>
        </div>
        <div className="bx-h11 anybox">
          <img
            src={images.s_symbols}
            alt="alt"
            onContextMenu={preventContextMenu}
          />
        </div>
        <div className="bx-d16 anybox">
          <img
            src={images.s_symbols}
            alt="alt"
            onContextMenu={preventContextMenu}
          />
        </div>
        <div className="bx-d21 anybox">
          <img
            src={images.h_south}
            alt="alt"
            onContextMenu={preventContextMenu}
          />
          <span
            className="hcp-display"
            style={{ color: showHcp ? "#666666" : "#f8f8f8" }}
          >
            ({hands[2] && hands[2].length > 0 ? hcpCalc(hands[2]) : 0})
          </span>
        </div>
        <div
          className="suit-spd-n suit-container spd"
          style={{ color: visibilities["spd-n"] ? "#000000" : "#f8f8f8" }}
        >
          {displaySuit(hands[0], 0)}
        </div>
        <div
          className="suit-hrt-n suit-container hrt"
          style={{ color: visibilities["hrt-n"] ? "#dc2626" : "#f8f8f8" }}
        >
          {displaySuit(hands[0], 1)}
        </div>
        <div
          className="suit-dmd-n suit-container dmd"
          style={{ color: visibilities["dmd-n"] ? "#dc2626" : "#f8f8f8" }}
        >
          {displaySuit(hands[0], 2)}
        </div>
        <div
          className="suit-clb-n suit-container clb"
          style={{ color: visibilities["clb-n"] ? "#000000" : "#f8f8f8" }}
        >
          {displaySuit(hands[0], 3)}
        </div>
        <div
          className="suit-spd-e suit-container spd"
          style={{ color: visibilities["spd-e"] ? "#000000" : "#f8f8f8" }}
        >
          {displaySuit(hands[1], 0)}
        </div>
        <div
          className="suit-hrt-e suit-container hrt"
          style={{ color: visibilities["hrt-e"] ? "#dc2626" : "#f8f8f8" }}
        >
          {displaySuit(hands[1], 1)}
        </div>
        <div
          className="suit-dmd-e suit-container dmd"
          style={{ color: visibilities["dmd-e"] ? "#dc2626" : "#f8f8f8" }}
        >
          {displaySuit(hands[1], 2)}
        </div>
        <div
          className="suit-clb-e suit-container clb"
          style={{ color: visibilities["clb-e"] ? "#000000" : "#f8f8f8" }}
        >
          {displaySuit(hands[1], 3)}
        </div>
        <div
          className="suit-spd-s suit-container spd"
          style={{ color: visibilities["spd-s"] ? "#000000" : "#f8f8f8" }}
        >
          {displaySuit(hands[2], 0)}
        </div>
        <div
          className="suit-hrt-s suit-container hrt"
          style={{ color: visibilities["hrt-s"] ? "#dc2626" : "#f8f8f8" }}
        >
          {displaySuit(hands[2], 1)}
        </div>
        <div
          className="suit-dmd-s suit-container dmd"
          style={{ color: visibilities["dmd-s"] ? "#dc2626" : "#f8f8f8" }}
        >
          {displaySuit(hands[2], 2)}
        </div>
        <div
          className="suit-clb-s suit-container clb"
          style={{ color: visibilities["clb-s"] ? "#000000" : "#f8f8f8" }}
        >
          {displaySuit(hands[2], 3)}
        </div>
        <div
          className="suit-spd-w suit-container spd"
          style={{ color: visibilities["spd-w"] ? "#000000" : "#f8f8f8" }}
        >
          {displaySuit(hands[3], 0)}
        </div>
        <div
          className="suit-hrt-w suit-container hrt"
          style={{ color: visibilities["hrt-w"] ? "#dc2626" : "#f8f8f8" }}
        >
          {displaySuit(hands[3], 1)}
        </div>
        <div
          className="suit-dmd-w suit-container dmd"
          style={{ color: visibilities["dmd-w"] ? "#dc2626" : "#f8f8f8" }}
        >
          {displaySuit(hands[3], 2)}
        </div>
        <div
          className="suit-clb-w suit-container clb"
          style={{ color: visibilities["clb-w"] ? "#000000" : "#f8f8f8" }}
        >
          {displaySuit(hands[3], 3)}
        </div>
        <div
          className="bx-a1 anybox"
          data-tooltip="true"
          onMouseEnter={() => handleTooltipEnter("tta-01")}
          onMouseLeave={handleTooltipLeave}
          onTouchStart={() => handleTouchStart("tta-01")}
          onTouchEnd={handleTouchEnd}
        >
          <img
            src={images.title_main}
            alt="alt"
            onContextMenu={preventContextMenu}
          />
        </div>
        <div
          className="bx-a4 anybox"
          data-tooltip="true"
          onMouseEnter={() => handleTooltipEnter("tta-01")}
          onMouseLeave={handleTooltipLeave}
          onTouchStart={() => handleTouchStart("tta-01")}
          onTouchEnd={handleTouchEnd}
        >
          <img
            src={images.help_icon}
            alt="alt"
            onContextMenu={preventContextMenu}
          />
        </div>
        <div
          className="bx-f25 anybox"
          data-tooltip="true"
          onMouseEnter={() => handleTooltipEnter("tti-01")}
          onMouseLeave={handleTooltipLeave}
          onTouchStart={() => handleTouchStart("tti-01")}
          onTouchEnd={handleTouchEnd}
        >
          <img
            src={images.help_icon}
            alt="alt"
            onContextMenu={preventContextMenu}
          />
        </div>
        <div
          className="bx-f28 anybox"
          data-tooltip="true"
          onMouseEnter={() => handleTooltipEnter("tti-02")}
          onMouseLeave={handleTooltipLeave}
          onTouchStart={() => handleTouchStart("tti-02")}
          onTouchEnd={handleTouchEnd}
        >
          <img
            src={images.help_icon}
            alt="alt"
            onContextMenu={preventContextMenu}
          />
        </div>
        <div className="bx-a31 anybox"></div>
        <div className="bx-c31 anybox" onClick={handleScreenshot}>
          <img
            src={images.ss_88}
            alt="Screenshot"
            onContextMenu={preventContextMenu}
          />
        </div>
        <div
          className="bx-e31 anybox"
          data-tooltip="true"
          onMouseEnter={() => handleTooltipEnter("tti-03")}
          onMouseLeave={handleTooltipLeave}
          onTouchStart={() => handleTouchStart("tti-03")}
          onTouchEnd={handleTouchEnd}
        >
          <img
            src={images.help_icon}
            alt="alt"
            onContextMenu={preventContextMenu}
          />
        </div>
        <div className="bx-f31 anybox"></div>
        <div
          className="bx-prop"
          data-tooltip="true"
          onMouseEnter={() => handleTooltipEnter("tta-05")}
          onMouseLeave={handleTooltipLeave}
          onTouchStart={() => handleTouchStart("tta-05")}
          onTouchEnd={handleTouchEnd}
        >
          <div>
            Find-a-Hand<sup>TM</sup>
          </div>
          <div>© 2025, JHC Co.</div>
          <div>by S.Conover</div>
          <div>{new Date().toLocaleDateString()}</div>
          <div>{new Date().toLocaleTimeString()}</div>
        </div>
        <div
          className="bx-m21 anybox"
          data-tooltip="true"
          onClick={handleHcpToggle}
          onMouseEnter={() => handleTooltipEnter("tta-04")}
          onMouseLeave={handleTooltipLeave}
          onTouchStart={() => handleTouchStart("tta-04")}
          onTouchEnd={handleTouchEnd}
        >
          <img
            src={showHcp ? images.pts_y : images.pts_n}
            alt="Toggle HCP visibility"
            onContextMenu={preventContextMenu}
          />
        </div>
        <div className="bx-c22">
          Hand type: {pats.find((p) => p.id === sel)?.name || "Unknown"}
        </div>
        <div className="bx-f1 anybox">
          <img
            src={images.mytag}
            alt="alt"
            onContextMenu={preventContextMenu}
          />
        </div>
        <div
          className="bx-f2 anybox"
          data-tooltip="true"
          onMouseEnter={() => handleTooltipEnter("tta-03")}
          onMouseLeave={handleTooltipLeave}
          onTouchStart={() => handleTouchStart("tta-03")}
          onTouchEnd={handleTouchEnd}
        >
          Steve C: PhD, Life Master, ACBL teacher
        </div>
        <div
          className={`bx-htyp01 anybox ${sel === "htyp01" ? "selected" : ""} `}
          data-tooltip="true"
          onClick={() => handleHandTypeClick("htyp01")}
          onMouseEnter={() => handleTooltipEnter("tth-01")}
          onMouseLeave={handleTooltipLeave}
          onTouchStart={() => handleTouchStart("tth-01")}
          onTouchEnd={handleTouchEnd}
        >
          <img
            src={sel === "htyp01" ? images.htyp01c : images.htyp01a}
            alt="Partscore hand"
          />
        </div>
        <div
          className={`bx-htyp02 anybox ${sel === "htyp02" ? "selected" : ""} `}
          data-tooltip="true"
          onClick={() => handleHandTypeClick("htyp02")}
          onMouseEnter={() => handleTooltipEnter("tth-02")}
          onMouseLeave={handleTooltipLeave}
          onTouchStart={() => handleTouchStart("tth-02")}
          onTouchEnd={handleTouchEnd}
        >
          <img
            src={sel === "htyp02" ? images.htyp02c : images.htyp02a}
            alt="Should I open?"
          />
        </div>
        <div
          className={`bx-htyp03 anybox ${sel === "htyp03" ? "selected" : ""}`}
          data-tooltip="true"
          onClick={() => handleHandTypeClick("htyp03")}
          onMouseEnter={() => handleTooltipEnter("tth-03")}
          onMouseLeave={handleTooltipLeave}
          onTouchStart={() => handleTouchStart("tth-03")}
          onTouchEnd={handleTouchEnd}
        >
          <img
            src={sel === "htyp03" ? images.htyp03c : images.htyp03a}
            alt="Game? or not?"
          />
        </div>
        <div
          className={`bx-htyp04 anybox ${sel === "htyp04" ? "selected" : ""}`}
          data-tooltip="true"
          onClick={() => handleHandTypeClick("htyp04")}
          onMouseEnter={() => handleTooltipEnter("tth-04")}
          onMouseLeave={handleTooltipLeave}
          onTouchStart={() => handleTouchStart("tth-04")}
          onTouchEnd={handleTouchEnd}
        >
          <img
            src={sel === "htyp04" ? images.htyp04c : images.htyp04a}
            alt="Slam? or not?"
          />
        </div>
        <div
          className={`bx-htyp05 anybox ${sel === "htyp05" ? "selected" : ""}`}
          data-tooltip="true"
          onClick={() => handleHandTypeClick("htyp05")}
          onMouseEnter={() => handleTooltipEnter("tth-05")}
          onMouseLeave={handleTooltipLeave}
          onTouchStart={() => handleTouchStart("tth-05")}
          onTouchEnd={handleTouchEnd}
        >
          <img
            src={sel === "htyp05" ? images.htyp05c : images.htyp05a}
            alt="Should I preempt?"
          />
        </div>
        <div
          className={`bx-htyp06 anybox ${sel === "htyp06" ? "selected" : ""}`}
          data-tooltip="true"
          onClick={() => handleHandTypeClick("htyp06")}
          onMouseEnter={() => handleTooltipEnter("tth-06")}
          onMouseLeave={handleTooltipLeave}
          onTouchStart={() => handleTouchStart("tth-06")}
          onTouchEnd={handleTouchEnd}
        >
          <img
            src={sel === "htyp06" ? images.htyp06c : images.htyp06a}
            alt="Blockbuster!"
          />
        </div>
        <div
          className={`bx-htyp07 anybox ${sel === "htyp07" ? "selected" : ""}`}
          data-tooltip="true"
          onClick={() => handleHandTypeClick("htyp07")}
          onMouseEnter={() => handleTooltipEnter("tth-07")}
          onMouseLeave={handleTooltipLeave}
          onTouchStart={() => handleTouchStart("tth-07")}
          onTouchEnd={handleTouchEnd}
        >
          <img
            src={sel === "htyp07" ? images.htyp07c : images.htyp07a}
            alt="1-suited hand"
          />
        </div>
        <div
          className={`bx-htyp08 anybox ${sel === "htyp08" ? "selected" : ""}`}
          data-tooltip="true"
          onClick={() => handleHandTypeClick("htyp08")}
          onMouseEnter={() => handleTooltipEnter("tth-08")}
          onMouseLeave={handleTooltipLeave}
          onTouchStart={() => handleTouchStart("tth-08")}
          onTouchEnd={handleTouchEnd}
        >
          <img
            src={sel === "htyp08" ? images.htyp08c : images.htyp08a}
            alt="2-suited hand"
          />
        </div>
        <div
          className={`bx-htyp09 anybox ${sel === "htyp09" ? "selected" : ""}`}
          data-tooltip="true"
          onClick={() => handleHandTypeClick("htyp09")}
          onMouseEnter={() => handleTooltipEnter("tth-09")}
          onMouseLeave={handleTooltipLeave}
          onTouchStart={() => handleTouchStart("tth-09")}
          onTouchEnd={handleTouchEnd}
        >
          <img
            src={sel === "htyp09" ? images.htyp09c : images.htyp09a}
            alt="Balanced, 15-19"
          />
        </div>
        <div
          className={`bx-htyp10 anybox ${sel === "htyp10" ? "selected" : ""}`}
          data-tooltip="true"
          onClick={() => handleHandTypeClick("htyp10")}
          onMouseEnter={() => handleTooltipEnter("tth-10")}
          onMouseLeave={handleTooltipLeave}
          onTouchStart={() => handleTouchStart("tth-10")}
          onTouchEnd={handleTouchEnd}
        >
          <img
            src={sel === "htyp10" ? images.htyp10c : images.htyp10a}
            alt="Balanced, 20+"
          />
        </div>
        <div
          className={`bx-htyp11 anybox ${sel === "htyp11" ? "selected" : ""}`}
          data-tooltip="true"
          onClick={() => handleHandTypeClick("htyp11")}
          onMouseEnter={() => handleTooltipEnter("tth-11")}
          onMouseLeave={handleTooltipLeave}
          onTouchStart={() => handleTouchStart("tth-11")}
          onTouchEnd={handleTouchEnd}
        >
          <img
            src={sel === "htyp11" ? images.htyp11c : images.htyp11a}
            alt="16+, any shape"
          />
        </div>
        <div
          className={`bx-htyp12 anybox ${sel === "htyp12" ? "selected" : ""}`}
          data-tooltip="true"
          onClick={() => handleHandTypeClick("htyp12")}
          onMouseEnter={() => handleTooltipEnter("tth-12")}
          onMouseLeave={handleTooltipLeave}
          onTouchStart={() => handleTouchStart("tth-12")}
          onTouchEnd={handleTouchEnd}
        >
          <img
            src={sel === "htyp12" ? images.htyp12c : images.htyp12a}
            alt="Strong, unbalanced"
          />
        </div>
        <div
          className={`bx-htyp13 anybox ${sel === "htyp13" ? "selected" : ""}`}
          data-tooltip="true"
          onClick={() => handleHandTypeClick("htyp13")}
          onMouseEnter={() => handleTooltipEnter("tth-13")}
          onMouseLeave={handleTooltipLeave}
          onTouchStart={() => handleTouchStart("tth-13")}
          onTouchEnd={handleTouchEnd}
        >
          <img
            src={sel === "htyp13" ? images.htyp13c : images.htyp13a}
            alt="Hercules 1-suiter"
          />
        </div>
        <div
          className={`bx-htyp14 anybox ${sel === "htyp14" ? "selected" : ""}`}
          data-tooltip="true"
          onClick={() => handleHandTypeClick("htyp14")}
          onMouseEnter={() => handleTooltipEnter("tth-14")}
          onMouseLeave={handleTooltipLeave}
          onTouchStart={() => handleTouchStart("tth-14")}
          onTouchEnd={handleTouchEnd}
        >
          <img
            src={sel === "htyp14" ? images.htyp14c : images.htyp14a}
            alt="Sorry, partner..."
          />
        </div>
        <div
          className={`bx-htyp15 anybox ${sel === "htyp15" ? "selected" : ""}`}
          data-tooltip="true"
          onClick={() => handleHandTypeClick("htyp15")}
          onMouseEnter={() => handleTooltipEnter("tth-15")}
          onMouseLeave={handleTooltipLeave}
          onTouchStart={() => handleTouchStart("tth-15")}
          onTouchEnd={handleTouchEnd}
        >
          <img
            src={sel === "htyp15" ? images.htyp15c : images.htyp15a}
            alt="Yarborough"
          />
        </div>
        <div
          className={`bx-htyp16 anybox ${sel === "htyp16" ? "selected" : ""}`}
          data-tooltip="true"
          onClick={() => handleHandTypeClick("htyp16")}
          onMouseEnter={() => handleTooltipEnter("tth-16")}
          onMouseLeave={handleTooltipLeave}
          onTouchStart={() => handleTouchStart("tth-16")}
          onTouchEnd={handleTouchEnd}
        >
          <img
            src={sel === "htyp16" ? images.htyp16c : images.htyp16a}
            alt="Surprise me!"
          />
        </div>
        <div
          className="bx-filler anybox"
          style={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            fontSize: "0.6rem",
            color: "#999999",
          }}
          data-tooltip="true"
          onMouseEnter={() => handleTooltipEnter("tta-98")}
          onMouseLeave={handleTooltipLeave}
          onTouchStart={() => handleTouchStart("tta-98")}
          onTouchEnd={handleTouchEnd}
        >
          {lastAttempts > 0 && `${lastAttempts}`}
        </div>
        <div className="rdltitle anybox">Partial redeal</div>
        <div className="rdlbox anybox">
          <img
            src={images.rdl_ew}
            alt="Redeal E/W"
            className={tweakSel === "ew" ? "selected" : ""}
            onClick={() => handleTweakClick("ew")}
            onContextMenu={(e) => e.preventDefault()}
          />
          <img
            src={images.rdl_wne}
            alt="Redeal W/N/E"
            className={tweakSel === "wne" ? " selected" : ""}
            onClick={() => handleTweakClick("wne")}
            onContextMenu={(e) => e.preventDefault()}
          />
        </div>
        <div className="swptitle anybox">Swap 2 hands</div>
        <div className="swpbox anybox">
          <img
            src={images.swp_nw}
            alt="Swap N/W"
            onClick={() => handleTweakClick("swapNW")}
            onContextMenu={(e) => e.preventDefault()}
          />
          <img
            src={images.swp_ne}
            alt="Swap N/E"
            onClick={() => handleTweakClick("swapNE")}
            onContextMenu={(e) => e.preventDefault()}
          />
        </div>

        <div className="bx-h23 anybox tooltip-container">
          {activeTooltipId && tooltipsData[activeTooltipId] ? (
            <div className="tooltip-content">
              <strong className="tooltip-title">
                {getTooltipContent(activeTooltipId).title}
              </strong>
              <p>{getTooltipContent(activeTooltipId).content}</p>
            </div>
          ) : (
            <div className="tooltip-content">
              <strong className="tooltip-title">
                This area is for helper notes.
              </strong>
              <p>
                Hover or tap anything you see on this screen. If there's a note
                about it, you'll see it in this box. [And when you're done
                reading it, you can hover or tap anyplace else to get rid of
                it.]
              </p>
            </div>
          )}
        </div>

        <div className="bx-a23 anybox">Tweak buttons:</div>
        <div className="sshot-area"></div>
      </div>
      <div className="box2">
        <div
          data-tooltip="true"
          onMouseEnter={() => handleTooltipEnter("tti-04")}
          onMouseLeave={handleTooltipLeave}
          onTouchStart={() => handleTouchStart("tti-04")}
          onTouchEnd={handleTouchEnd}
        >
          <img
            src={images.vis_title}
            className="big-btn"
            alt="alt"
            onContextMenu={preventContextMenu}
          />
        </div>
        {visibilityButtons.map((button) => (
          <img
            key={button.id}
            src={
              activeVisibilityButton === button.id
                ? button.activeImg
                : button.idleImg
            }
            className={button.id === "sho_all" ? "big-btn" : "sm-btn"}
            alt={button.name}
            onClick={() => handleVisibilityClick(button.id)}
          />
        ))}
        <div
          className="bx-pbn"
          data-tooltip="true"
          onMouseEnter={() => handleTooltipEnter("tta-99")}
          onMouseLeave={handleTooltipLeave}
          onTouchStart={() => handleTouchStart("tta-99")}
          onTouchEnd={handleTouchEnd}
        >
          {currentPBN}
        </div>
      </div>
    </div>
  );
}

export default Fah01;
