import type { CatId } from "@/lib/state-types";
/**
 * The recorded lines in /public/voices/<cat>/<id>.mp3, where the id is lineId() of the
 * line's text. Ink is ElevenLabs' "Daniel", Marmalade is "Will", Quill is "Laura".
 */
export const VOICE_CLIPS: Record<CatId, string[]> = {
  black: ["1xguizx", "1ny84d1", "mq95b7", "1uia2m5", "udkfkw", "166744s", "keds6s", "171h0wy", "1619iwb", "ppc1sf", "pztxf9", "r2ax6z", "1te9q6l", "1c5b870", "1pu748", "1b39ctv", "1x4m2hr", "1fyqlgn", "l27t9o", "aynse8", "1yc1b9h", "13zt0df", "2273tk", "1vqx5wi", "unzpia", "1membse", "1xam3km", "k7dv6", "1oygyun", "ieoiha", "1il90pl", "13eexlx", "1rt8yew", "js639l", "1omktr1", "1i9qlz", "p247dk", "27j06n", "1vl0w95", "6ukq1h", "1l4pkyg", "1kqq6s2", "wsrwcg", "1ks6gj9", "mr1tv3", "hycv8h", "1r8i2ds", "eztvfx"],
  orange: ["13dob0x", "hlb9de", "1qwxt5p", "uqr4mz", "1k42fxl", "dese7o", "ips247", "1qkoh48", "8wex7m", "kxjic6", "1bmaoqy", "e16hdi", "17nel49", "18e4yzg", "1i5pty3", "127ie7t", "smmrwb", "1bp9rlz", "c4485k", "l81b4h", "1762ffd", "1nwk1ez", "1ae6yws", "1v7f9io", "62n0vq", "172t34v", "7pjtaz", "1qi4kgc", "k0u5zt", "1gm4idj", "x3w5o9", "1wsswbf", "xyyn7z", "qsq8vo", "yxbl8c", "fw1bqx", "qjz5kc", "qdpr9p", "1wvoulv", "d09wot", "pt2c4h", "1921o4w"],
  white: ["p6hqvv", "3b4k9v", "9yl6y7", "1e570cb", "1fxg0tl", "1ku72af", "10bj0t0", "704m35", "1ogig8e", "1525p5z", "odv8eu", "1s9iili", "2sxys7", "b14clx", "1er5m7g", "4hbmgb", "nbg7k5", "vclgm6", "13qf0dh", "16v3nbf", "1doa4tf", "r1dl4l", "1rzq1kk", "osfxai", "1d42tb9", "1ry80kz", "715xci", "jja8kj", "1f7g4l7", "1ktyp4l", "beepn2", "1p6vbok", "k3sb00", "1rct48u", "1vnoxf3", "c0e4s8", "1q7djik", "18bny0w", "f6uyaa", "1xc61ut", "1vbd8eh"],
};
