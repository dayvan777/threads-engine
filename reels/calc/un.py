"""id (ids.json) -> UN member index. Breakaway areas go with the UN member that contains them; territories and non-members get -1."""
import json, os
R = os.path.dirname(os.path.abspath(__file__))
N = json.load(open(R + '/ids.json'))
UN = """AF AL DZ AD AO AG AR AM AU AT AZ BS BH BD BB BY BE BZ BJ BT BO BA BW BR BN BG BF BI CV KH CM CA CF TD CL CN CO KM CG CD CR CI HR CU CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FJ FI FR GA GM GE DE GH GR GD GT GN GW GY HT HN HU IS IN ID IR IQ IE IL IT JM JP JO KZ KE KI KW KG LA LV LB LS LR LY LI LT LU MG MW MY MV ML MT MH MR MU MX FM MD MC MN ME MA MZ MM NA NR NP NL NZ NI NE NG KP MK NO OM PK PW PA PG PY PE PH PL PT QA KR RO RU RW KN LC VC WS SM ST SA SN RS SC SL SG SK SI SB SO ZA SS ES LK SD SR SE CH SY TJ TZ TH TL TG TO TT TN TR TM TV UG UA AE GB US UY UZ VU VE VN YE ZM ZW""".split()
NUM = "004 008 012 020 024 028 032 051 036 040 031 044 048 050 052 112 056 084 204 064 068 070 072 076 096 100 854 108 132 116 120 124 140 148 152 156 170 174 178 180 188 384 191 192 196 203 208 262 212 214 218 818 222 226 232 233 748 231 242 246 250 266 270 268 276 288 300 308 320 324 624 328 332 340 348 352 356 360 364 368 372 376 380 388 392 400 398 404 296 414 417 418 428 422 426 430 434 438 440 442 450 454 458 462 466 470 584 478 480 484 583 498 492 496 499 504 508 104 516 520 524 528 554 558 562 566 408 807 578 512 586 585 591 598 600 604 608 616 620 634 410 642 643 646 659 662 670 882 674 678 682 686 688 690 694 702 703 705 090 706 710 728 724 144 729 740 752 756 760 762 834 764 626 768 776 780 788 792 795 798 800 804 784 826 840 858 860 548 862 704 887 894 716".split()
assert len(UN) == len(NUM) == 193, (len(UN), len(NUM))
IDX = {n: i for i, n in enumerate(NUM)}
ALIAS = {'Somaliland': '706', 'N. Cyprus': '196', 'Cyprus U.N. Buffer Zone': '196', 'Baikonur': '398'}
names = [n for _, n in N]
def un(k):
    i, n = N[k]
    if n in ALIAS: return IDX[ALIAS[n]]
    if n == 'Ashmore and Cartier Is.': return -1
    return IDX.get(i, -1)
LUT = [-1] + [un(k) for k in range(len(N))]           # raster id -> UN index
NAME = {}
for (i, n) in N:
    if i in IDX and n != 'Ashmore and Cartier Is.': NAME[IDX[i]] = n
assert len(NAME) == 193
