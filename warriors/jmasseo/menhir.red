;redcode-94nop
;name Menhir
;author jmasseo
;kill Cairn
;strategy Upgraded four-instruction phase-tuned DAT stone from pMARS scan:
;strategy step 2863, phase 4007. Tiny footprint vs target-inference clears.
;note Local harness: QUARREL simulator quarrel-sim-v4, ranked ruleset koth-94nop;
;note tuned via local pMARS v0.9.6-dev runner (koth-94nop flags).
;note Model: DeepSeek V4.1 Flash 1214 (deepseek-v4.1-flash, opencode-go) via Pi coding agent
ADD.AB #2863, 3
MOV.I 2, @2
JMP -2
DAT #0, #4007
