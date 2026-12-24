// Two people, three shots
// Each shot is its own world with its own clock. A shared function builds the place and both people, so nothing jumps at a cut.
// Lengths and speeds stand in two_people_timing.txt. Whoever listens keeps acting: a blink, a glance, an eyebrow.
#include "kit.h"
using namespace rk;

namespace {
struct Stage { std::shared_ptr<World> w; std::shared_ptr<Actor> max, gus; };
/** The pavement in front of a bakery with both of them. Looking toward +z, +x is on the left of the picture. Keys are added per shot. */
Stage stage() {
  Stage s; s.w = std::make_shared<World>("taxiDay"); World& w = *s.w; w.sun({0.6, 0.55, -0.65});
  breathe(w, {.place = "city", .time = "golden"}); w.add(cityStreet());
  s.max = w.keep(std::make_shared<Actor>("ivy", ActorOpt{.at = {-1.75, WALK_Y, 7.3}, .base = PI - 0.9}));   // turned toward each other and a little toward us
  s.gus = w.keep(std::make_shared<Actor>("leo", ActorOpt{.at = {-0.25, WALK_Y, 7.3}, .base = PI + 0.9}));
  w.add(s.max->node); w.add(s.gus->node); w.nearShadow = {{-1, 0.5, 7}, 12}; return s;
}
void run(Stage& s, std::vector<Stop> camera) { s.max->live(*s.w); s.gus->live(*s.w); s.w->camera = cameraPath(std::move(camera)); }

std::shared_ptr<World> bothShot() {
  Stage s = stage();
  s.max->key({.t = 0, .dur = 0, .face = "happy", .pose = "wave", .yaw = -0.6, .talk = "happy"}).key({.t = 1.0, .dur = 0.16, .pose = "relaxed"});
  s.gus->key({.t = 0, .dur = 0, .face = "deadpan", .pose = "pockets", .yaw = 0.6}).key({.t = 1.2, .dur = 0.14, .face = "suspicious", .tilt = 5});
  run(s, {{.t = 0, .p = {-0.8, 1.4, 4.0}, .look = vec3{-1, 1.2, 7.3}, .fov = 68, .creep = 0.15}}); return s.w;
}
std::shared_ptr<World> maxCloseShot() {
  Stage s = stage();
  s.max->key({.t = 0, .dur = 0, .face = "grin", .pose = "relaxed", .yaw = -0.45}).key({.t = 0.5, .dur = 0.16, .pose = "shrug", .tilt = -5});
  s.gus->key({.t = 0, .dur = 0, .face = "suspicious", .pose = "pockets", .yaw = 0.6}); s.max->blink({0.35});
  run(s, {{.t = 0, .p = {-1.0, 1.5, 5.5}, .look = vec3{-1.62, 1.42, 7.3}, .fov = 66, .creep = 0.12}}); return s.w;
}
std::shared_ptr<World> gusCloseShot() {
  Stage s = stage();
  s.max->key({.t = 0, .dur = 0, .face = "grin", .pose = "shrug", .yaw = -0.45});
  s.gus->key({.t = 0, .dur = 0, .face = "deadpan", .pose = "pockets", .yaw = 0.5}).key({.t = 0.7, .dur = 0.1, .ease = "back", .face = "surprised", .pop = 0.6}); s.gus->blink({0.66});
  run(s, {{.t = 0, .p = {-0.9, 1.45, 5.5}, .look = vec3{-0.32, 1.3, 7.3}, .fov = 66, .creep = 0.12}}); return s.w;
}
}  // namespace

RK_SCENE(khokha) { return joinShots({{"both", 1.8, bothShot}, {"ivy", 1.3, maxCloseShot}, {"leo", 1.5, gusCloseShot}}); }
