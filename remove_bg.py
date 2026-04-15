from PIL import Image
import os

def remove_black_bg(input_path, output_path, threshold=25):
    if not os.path.exists(input_path):
        print(f"File not found: {input_path}")
        return
        
    img = Image.open(input_path)
    img = img.convert("RGBA")
    
    datas = img.getdata()
    newData = []
    
    for item in datas:
        # Check against pure black/dark grey
        r, g, b, a = item
        # If the pixel is dark, we make it transparent
        max_val = max(r, g, b)
        if max_val <= threshold:
            newData.append((0, 0, 0, 0))
        elif max_val < threshold + 40:
            # Smooth transition for anti-aliasing edges
            alpha = int(((max_val - threshold) / 40.0) * 255)
            newData.append((r, g, b, min(a, alpha)))
        else:
            newData.append(item)
            
    img.putdata(newData)
    img.save(output_path, "PNG")
    print(f"Saved transparent logo to {output_path}")

input_img = r"e:\RedBotInnovations\redbot-ascend\frontend\src\assets\RedBot_logo.png"
remove_black_bg(input_img, input_img)
