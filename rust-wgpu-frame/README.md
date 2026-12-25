# rust-wgpu-frame

تجربة فريم 3D واحد بمحرك wgpu (Rust + Vulkan/Lavapipe على GitHub Actions):
بيئة بأسلوب PUBG وقت الغروب — مبنى، طريق، برج مراقبة، صناديق، براميل،
أكياس رمل، أشجار وعشب — بإضاءة قمر وظلال وخامات إجرائية وضباب وbloom.

التشغيل: `cargo run --release` (يحتاج تعريف Vulkan؛ على CI بيتركب Lavapipe).
الناتج: `frame-3d.png` بمقاس 1080x1920.
