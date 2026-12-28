;redcode-94nop
;kill Shredder
;name One Shot
;author Jonathan and Claude
;strategy Compares pairs of cells until two differ, then stops scanning for good. From just behind
;strategy the find it clears forward around the core: two passes of SPL # to choke the enemy with
;strategy useless processes, then DAT passes that kill them.
;strategy The one-shot idea is old: see Paul Kline's and John Metcalf's. The code and constants are ours.
;assert CORESIZE==8000
 org pt
; Scan: move both pointers 925 cells and compare. The DJN always jumps back, leaving a trail.
sc add.f in, pt
pt sne.i 57, 70
 djn.f sc, <pt-1500
; Found something. Turn the compare into a pointer: A picks the bomb, B is the target.
 mov.a #b1-pt, pt
 sub.ab #41, pt
; Clear. When a pass comes round to pt it overwrites pt with the bomb, and the bomb's own fields
; pick the next bomb and restart just past this code. The two decrements are imp gates.
cl spl #0, <pt-39
 mov.i *pt, >pt
 mov.i *pt, >pt
 mov.i *pt, >pt
 djn.f cl+1, <pt-44
; Three blank cells: they roughly double the wins against a plain imp
 dat 0, 0
 dat 0, 0
 dat 0, 0
b1 spl #b2-pt, 28
b2 spl #b3-pt, 28
b3 dat <b3-pt, <28
in dat 925, 925
 end
