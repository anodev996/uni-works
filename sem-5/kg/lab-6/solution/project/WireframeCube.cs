using OpenTK;
using OpenTK.Graphics.OpenGL;

namespace project
{
    public class WireframeCube
    {
        private readonly float _size;

        public WireframeCube(float size = 2.4f)
        {
            _size = size / 2.0f;
        }

        public void Draw()
        {
            GL.LineWidth(2.0f);
            GL.Color3(0.15f, 0.15f, 0.20f);

            float s = _size;

            GL.Begin(PrimitiveType.Lines);

            GL.Vertex3(-s, -s, -s); GL.Vertex3(s, -s, -s);
            GL.Vertex3(s, -s, -s); GL.Vertex3(s, s, -s);
            GL.Vertex3(s, s, -s); GL.Vertex3(-s, s, -s);
            GL.Vertex3(-s, s, -s); GL.Vertex3(-s, -s, -s);

            GL.Vertex3(-s, -s, s); GL.Vertex3(s, -s, s);
            GL.Vertex3(s, -s, s); GL.Vertex3(s, s, s);
            GL.Vertex3(s, s, s); GL.Vertex3(-s, s, s);
            GL.Vertex3(-s, s, s); GL.Vertex3(-s, -s, s);

            GL.Vertex3(-s, -s, -s); GL.Vertex3(-s, -s, s);
            GL.Vertex3(s, -s, -s); GL.Vertex3(s, -s, s);
            GL.Vertex3(s, s, -s); GL.Vertex3(s, s, s);
            GL.Vertex3(-s, s, -s); GL.Vertex3(-s, s, s);

            GL.End();
        }
    }
}