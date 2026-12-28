/* 四隻腳的年獸怎麼走：產生給主機跑的程式（SPIKE App 的 Python，主機 3 版）。
   左右兩邊要一直差半圈，斜對角的腳才會一起踩。做法：兩邊各記一個「應該轉到哪」，每 0.02 秒往前加一點，哪一邊落後就快一點。
   差半圈差得不準，牠就會走歪（差 10 度，一圈歪 3 度），所以用主機的陀螺儀看自己朝哪邊，歪了就讓左邊多轉或少轉一點，調回來。
   往後走的時候，同樣的調法效果是反的、又很弱（MuJoCo 量的），所以往後不調。馬達或陀螺儀的方向萬一跟文件寫的相反，會越調越歪：
   調到底 1.5 秒還在變歪，就自己換另一邊調（fix）。
   藍色插銷在最上面的時候，馬達是幾度，由孩子對一次（parts.top，一個插座記一個數字）；之後每次開始，左邊自己轉到差半圈的地方。
   four/play.py 把這裡產生的程式接到 MuJoCo 的四腳年獸上真的跑過。 */
import { HUES } from "./spike.js?v=2026.12.28.10";

const P = i => "port." + "ABCDEF"[i];
/* 碰到怕的顏色以後做什麼：叫什麼、呼叫哪一個、說明 */
export const ACTS = { back: ["往後逃", "back()", "往後逃"], spin: ["轉圈圈", "spin()", "原地轉身"], stop: ["停住", "freeze()", "停住不動"] };
/* turn：0 照插的（左邊插左邊），1 左右對調。走反了就換另一種 */
const side = (parts, turn) => { const [l, r] = turn % 2 ? [parts.legs[1], parts.legs[0]] : parts.legs, top = parts.top || {}; return { l, r, lt: top[l] || 0, rt: top[r] || 0 }; };
const RATE = 8; // 速度 40 是每秒 320 度，差不多一秒一圈

/* 共用的開頭：兩邊的馬達、對齊、走一小步 */
const head = (g, mods, c, speed, two) => `import runloop, ${mods}
from hub import port, motion_sensor
${speed}
RIGHT = ${P(g.r)}${c("右邊的馬達")}
LEFT = ${P(g.l)}${c("左邊的馬達")}
RIGHT_TOP = ${g.rt}${c(`${two ? "米色插銷在最前面" : "藍色插銷在最上面"}的時候，右邊的馬達是幾度`)}
LEFT_TOP = ${g.lt}${c("左邊的馬達是幾度")}
PACE = SPEED * ${RATE / 50}${c("一小步轉幾度，一秒 50 小步")}
goal = [0, 0]${c("右邊、左邊應該轉到哪裡，往前是正的")}
home = [0]${c(`開始的時候，右邊的${two ? "米色插銷離最前面" : "藍色插銷離最上面"}幾度`)}
aim = [0]${c("要走的方向")}
bend = [0]${c("左邊多轉幾度，走歪了就用這個調回來")}
fix = [-3, 0, 0]${c("歪 1 度，左邊就少轉 3 度")}

async def ${two ? "even" : "line_up"}():${c("左邊轉到跟右邊差半圈，" + (two ? "兩隻腳才會輪流踩" : "斜對角的腳才會一起踩"))}
    motor.stop(RIGHT)
    for i in range(2):
        r = motor.absolute_position(RIGHT) - RIGHT_TOP
        l = LEFT_TOP - motor.absolute_position(LEFT)
        more = (r - l) % 360 - 180${c("左邊還要轉幾度，才剛好差 180")}
        if abs(more) > 3:
            await motor.run_for_degrees(LEFT, -int(more), 360)
    home[0] = motor.absolute_position(RIGHT) - RIGHT_TOP
    goal[0] = goal[1] = 0
    motor.reset_relative_position(RIGHT, 0)
    motor.reset_relative_position(LEFT, 0)
${two ? `
async def line_up():${c("歸零：右腳在最前面、左腳在最後面，一前一後才能走")}
    await even()
    more = (180 - home[0]) % 360 - 180
    if abs(more) > 4:${c("還沒到，就兩隻腳一起走過去，車身才不會被推歪")}
        way = PACE if more > 0 else -PACE
        while abs(goal[0]) < abs(more) - 2:
            step(way, way)
            await runloop.sleep_ms(20)
        await still()
        await even()
` : ""}
def speed(way, late):${c("落後就快一點，超前就慢一點")}
    return int(max(-1000, min(1000, way * 50 + late * 8)))

def step(r, l):${c("走一小步：右邊、左邊各轉幾度")}
    a = goal[0] - motor.relative_position(RIGHT)
    b = goal[1] + bend[0] + motor.relative_position(LEFT)
    late = max(a if r > 0 else -a, b if l > 0 else -b)
    if late < 45:${c("有一邊落後太多，就先等它")}
        goal[0] += r
        goal[1] += l
    motor.run(RIGHT, speed(r, a))
    motor.run(LEFT, -speed(l, b))

def yaw():${c("主機裡面有陀螺儀，知道自己朝哪邊")}
    return motion_sensor.tilt_angles()[0] / 10

def rest():${c("停在原地，左右還是差半圈")}
    aim[0] = yaw()
    bend[0] = 0
    step(0, 0)

def straight(r, l):${c("走一小步，歪了就調回來")}
    face, up, tilt = motion_sensor.tilt_angles()
    off = (face / 10 - aim[0] + 180) % 360 - 180
    if r < 0 or abs(off) > 45 or abs(up) > 200 or abs(tilt) > 200:${c("往後走的時候不調；被拿起來了，就照新的方向走")}
        aim[0] = face / 10
        off = 0
    aim[0] += off / 1000
    more = max(-30, min(30, off * fix[0])) - bend[0]
    bend[0] += max(-1, min(1, more))
    if abs(bend[0]) < 29:
        fix[1] = 0
        fix[2] = abs(off)
    else:
        fix[1] += 1
        if fix[1] > 75 and abs(off) > fix[2] + 10:${c("調到底了還越來越歪，就是調反了，換另一邊")}
            fix[0] = -fix[0]
            fix[1] = 0
            fix[2] = abs(off)
    step(r, l)

async def still():${c("等兩邊都停好")}
    for i in range(30):
        rest()
        await runloop.sleep_ms(20)
        if i > 4 and abs(goal[0] - motor.relative_position(RIGHT)) < 8 and abs(goal[1] + bend[0] + motor.relative_position(LEFT)) < 8:
            break
`;
const none = () => "", talk = t => "  # " + t;

/* 牠的腦袋。沒裝耳朵：一直往前走，眼睛看到怕的顏色就逃；裝了耳朵（距離感測器）才多問一句 */
export function code({ see, speed, flee, hue, act, turn = 0, two }, parts, tell) {
  const c = tell ? talk : none, h = t => tell ? "\n# " + t : "", H = HUES[hue], A = ACTS[act], eye = parts.eye !== null && parts.eye !== undefined, g = side(parts, turn);
  const nums = `${h("可以改的數字，就是牠的腦袋")}
${eye ? `SEE = ${see}${c("看到幾公分內的東西")}
` : ""}SPEED = ${speed}${c("走多快，最多 100")}
FLEE = ${flee}${c("碰到" + H[0] + "，" + A[0] + "幾秒")}
${h("兩邊的馬達")}`;
  const does = { back: `async def back():${c("往後逃")}
    for i in range(FLEE * 50):
        straight(-PACE, -PACE)
        await runloop.sleep_ms(20)
`, spin: `async def spin():${c("一邊往前、一邊往後，就會轉身")}
    pace = min(PACE, 6.4)${c("轉身不能太快，太快會打滑")}
    end = goal[0] - (home[0] + goal[0] - 105) % 180${c("先往後退一點，退到最好轉身的那個姿勢")}
    while goal[0] > end:
        step(-pace, -pace)
        await runloop.sleep_ms(20)
    await still()
    total = max(1, round(FLEE * 50 * pace / 180)) * 180${c("轉半圈的倍數，左右才會還是差半圈")}
    n = int(total / pace) + 1
    end = goal[0] + total
    while goal[0] < end - 1:
        step(total / n, -total / n)
        await runloop.sleep_ms(20)
    await still()
`, stop: `async def freeze():${c("停住不動")}
    for i in range(FLEE * 50):
        rest()
        await runloop.sleep_ms(20)
` }[act];
  return `${head(g, `motor, ${eye ? "distance_sensor, " : ""}color_sensor, color`, c, nums, two)}
${does}
async def main():
    aim[0] = yaw()
    await line_up()
    now = ""
    while True:${c("一直重複，從上面開始問")}
        if color_sensor.color(${P(parts.nose)}) ${H[1]}:${c("眼睛看到" + H[0])}
            want = "flee"
${eye ? `        elif 0 < distance_sensor.distance(${P(parts.eye)}) < SEE * 10:${c("不然，耳朵聽到前面有東西（公分乘 10 是公釐）")}
            want = "go"
        else:${c("都沒有")}
            want = "wait"` : `        else:${c("不然")}
            want = "go"`}
        if want != now:
            now = want
            print(now)${c("告訴螢幕，哪一塊要亮")}
        if now == "flee":
            await ${A[1]}${c(A[2])}
            now = ""
        elif now == "go":
            straight(PACE, PACE)${c("往前走一小步")}
        else:
            rest()
        await runloop.sleep_ms(20)

runloop.run(main())
`; }
/* 剛好走幾圈就停：剛組好先走 3 圈看看；換了孔走 5 圈，跟電腦算的比 */
export const laps = ({ speed, turn = 0, n = 5, two }, parts) => `${head(side(parts, turn), "motor", none, `SPEED = ${speed}`, two)}
async def main():
    aim[0] = yaw()
    await line_up()
    n = int(${n * 360} / PACE) + 1
    while goal[0] < ${n * 360 - 1}:
        straight(${n * 360} / n, ${n * 360} / n)
        await runloop.sleep_ms(20)
    await still()
    motor.stop(RIGHT)
    motor.stop(LEFT)

runloop.run(main())
`;
/* 守村子（老師 2026-12-28 晚上定的玩法）：60 秒。拿對顏色牠就往後退，退完停一下，嗶一聲換一種怕的顏色再走；拿錯顏色，牠快走 2 秒就恢復。
   hues 三種顏色、order 換的順序都是網頁抽的。印 fear 0～2（換了）、flee、rush（拿錯了）、go，時間到印 over。
   拿錯的紙要拿開再拿來才算下一次，桌子的顏色被看成黃色也不會一直衝 */
export const match = two => ({ speed, flee, turn = 0, hues, order }, parts) => { const lamp = { red: "RED", blue: "BLUE", yellow: "YELLOW" }, fast = Math.min(100, Math.max(speed + 20, speed * 2)); return `${head(side(parts, turn), "motor, color_sensor, color", none, `SPEED = ${speed}
FLEE = ${flee}`, two).replace("import port, motion_sensor", "import port, motion_sensor, light, sound").replace("import runloop,", "from time import ticks_ms, ticks_diff\nimport runloop,")}
FAST = ${fast * RATE / 50}
SCARED = [${hues.map(h => h === "blue" ? "(color.BLUE, color.AZURE)" : `(color.${lamp[h]},)`).join(", ")}]
LAMP = [${hues.map(h => "color." + lamp[h]).join(", ")}]
ORDER = [${order.join(", ")}]

def change(k):
    light.color(light.POWER, LAMP[k])
    sound.beep(880, 350, 100)
    print("fear %d" % k)

async def main():
    aim[0] = yaw()
    await line_up()
    n = 0
    k = ORDER[0]
    change(k)
    began = ticks_ms()
    rush = 0
    wrong = 0
    held = 0
    while ticks_diff(ticks_ms(), began) < 60000:
        seen = color_sensor.color(${P(parts.nose)})
        if seen in SCARED[k]:
            print("flee")
            for i in range(FLEE * 50):
                straight(-PACE, -PACE)
                await runloop.sleep_ms(20)
            for i in range(30):
                rest()
                await runloop.sleep_ms(20)
            n = (n + 1) % len(ORDER)
            k = ORDER[n]
            change(k)
            rush = wrong = 0
            held = 10
            for i in range(30):
                rest()
                await runloop.sleep_ms(20)
            continue
        bad = False
        for s in SCARED:
            if seen in s:
                bad = True
        wrong = wrong + 1 if bad else 0
        if wrong == 4 and not held:
            rush = 100
            print("rush")
            sound.beep(220, 300, 100)
        if bad and wrong >= 4:
            held = 10
        elif held and not bad:
            held -= 1
        if rush:
            straight(FAST, FAST)
            rush -= 1
            if not rush:
                print("go")
        else:
            straight(PACE, PACE)
        await runloop.sleep_ms(20)
    motor.stop(RIGHT)
    motor.stop(LEFT)
    print("over")
    await sound.beep(660, 250, 100)
    await sound.beep(440, 700, 100)

runloop.run(main())
`; };
/* 歸零：兩邊都轉回「站好了」記下來的角度，走最近的那一邊，然後停住（老師 2026-12-28 說一開始應該先歸零） */
export const zero = ({ turn = 0 }, parts) => { const g = side(parts, turn); return `import runloop, motor
from hub import port

async def home(leg, top):
    motor.stop(leg)
    for i in range(3):
        more = (top - motor.absolute_position(leg) + 180) % 360 - 180
        if abs(more) > 2:
            await motor.run_for_degrees(leg, int(more), 200)

async def main():
    await home(${P(g.r)}, ${g.rt})
    await home(${P(g.l)}, ${g.lt})

runloop.run(main())
`; };
/* 兩隻腳的歸零：直接停在一腳前、一腳後，按「走走看」就能走。兩腳都在前面才開始的話，左腳要先在地上轉半圈，會把車身推歪（老師 2026-12-28 看出來的） */
export const split = ({ turn = 0 }, parts) => `${head(side(parts, turn), "motor", none, "SPEED = 25", true)}
async def main():
    await line_up()
    motor.stop(RIGHT)
    motor.stop(LEFT)

runloop.run(main())
`;
/* 走歪了，量一量（老師 2026-12-28 說可以用程式來測）：先歸零，再走 4 圈、不調方向，分開算右腳踩的半圈和左腳踩的半圈，各把車頭轉了幾度。
   最後印一行：foot 右腳 左腳 左右差半圈最多差幾度。前兩個是一圈 0.1 度，往左是正的。duo/probe.py 用知道答案的機器對過 */
export const probe = ({ turn = 0 }, parts) => `${head(side(parts, turn), "motor", none, "SPEED = 30", true)}
async def main():
    await line_up()
    await runloop.sleep_ms(300)
    turn = [0, 0]
    worst = 0
    last = motion_sensor.tilt_angles()[0]
    while goal[0] < 1440:
        step(PACE, PACE)
        await runloop.sleep_ms(20)
        now = motion_sensor.tilt_angles()[0]
        half = int((motor.relative_position(RIGHT) + home[0] - 75) % 360 // 180)
        turn[half] += (now - last + 1800) % 3600 - 1800
        last = now
        off = abs((motor.relative_position(RIGHT) + motor.relative_position(LEFT) + 180) % 360 - 180)
        if off > worst:
            worst = off
    await still()
    motor.stop(RIGHT)
    motor.stop(LEFT)
    print("foot %d %d %d" % (turn[0] // 4, turn[1] // 4, worst))
    await runloop.sleep_ms(200)

runloop.run(main())
`;
/* 兩隻腳走路的那台（duo.js）：同一套，碰到怕的顏色往後逃或停住（老師 2026-12-28 說留這兩種；這台不太能原地轉） */
export const duo = { code: (o, p, tell) => code({ ...o, act: o.act === "stop" ? "stop" : "back", two: true }, p, tell), laps: (o, p) => laps({ ...o, two: true }, p) };
