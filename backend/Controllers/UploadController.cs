using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using System;
using System.IO;
using System.Threading.Tasks;

namespace Kitchen.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class UploadController : ControllerBase
    {
        private readonly IWebHostEnvironment _env;

        public UploadController(IWebHostEnvironment env)
        {
            _env = env;
        }

        [HttpPost]
        public async Task<IActionResult> UploadImage(IFormFile? file, [FromBody] Base64UploadRequest? base64Request)
        {
            var uploadsFolder = Path.Combine(_env.WebRootPath ?? Path.Combine(Directory.GetCurrentDirectory(), "wwwroot"), "uploads");
            if (!Directory.Exists(uploadsFolder))
            {
                Directory.CreateDirectory(uploadsFolder);
            }

            // Case 1: Standard file upload
            if (file != null && file.Length > 0)
            {
                var fileExtension = Path.GetExtension(file.FileName).ToLower();
                var uniqueFileName = $"{Guid.NewGuid()}{fileExtension}";
                var filePath = Path.Combine(uploadsFolder, uniqueFileName);

                using (var stream = new FileStream(filePath, FileMode.Create))
                {
                    await file.CopyToAsync(stream);
                }

                var baseUrl = $"{Request.Scheme}://{Request.Host}";
                var fileUrl = $"{baseUrl}/uploads/{uniqueFileName}";
                return Ok(new { url = fileUrl, fileName = uniqueFileName });
            }

            // Case 2: Base64 data string
            if (base64Request != null && !string.IsNullOrWhiteSpace(base64Request.Base64Data))
            {
                try
                {
                    var data = base64Request.Base64Data;
                    var extension = ".jpg";
                    if (data.Contains("image/png")) extension = ".png";
                    if (data.Contains("image/webp")) extension = ".webp";

                    var cleanBase64 = data;
                    if (data.Contains(","))
                    {
                        cleanBase64 = data.Substring(data.IndexOf(",") + 1);
                    }

                    var bytes = Convert.FromBase64String(cleanBase64);
                    var uniqueFileName = $"{Guid.NewGuid()}{extension}";
                    var filePath = Path.Combine(uploadsFolder, uniqueFileName);

                    await System.IO.File.WriteAllBytesAsync(filePath, bytes);

                    var baseUrl = $"{Request.Scheme}://{Request.Host}";
                    var fileUrl = $"{baseUrl}/uploads/{uniqueFileName}";
                    return Ok(new { url = fileUrl, fileName = uniqueFileName });
                }
                catch (Exception ex)
                {
                    return BadRequest(new { message = "Invalid Base64 image data", error = ex.Message });
                }
            }

            return BadRequest(new { message = "No file or Base64 image payload provided." });
        }
    }

    public class Base64UploadRequest
    {
        public string Base64Data { get; set; } = string.Empty;
    }
}
