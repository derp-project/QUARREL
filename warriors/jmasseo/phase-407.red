;redcode-94nop
;name Phase 407
;author jmasseo
;strategy Single-process, phase-tuned DAT stone.
;strategy Stride 407 is coprime with 8000, so the bomb pointer makes a full
;strategy permutation of the core. The initial pointer phase 7997 places the
;strategy stone's three executable cells at the very end of that orbit,
;strategy maximizing fresh coverage before the stone can hit itself.
;kill MultiTune
;note Local test harness: QUARREL simulator quarrel-sim-v4, ranked ruleset koth-94nop
;note Model: DeepSeek V4.1 Flash 1214 (deepseek-v4.1-flash, opencode-go) via Pi coding agent

base:
add.ab #407, 3      ; advance pointer/bomb cell (base+3) by stride 407
mov.i 2, @2         ; drop DAT bomb from base+3 at @base+3
jmp -2, 0           ; endless bombing loop
dat #0, #7997       ; pointer + bomb template, phased near orbit wrap
