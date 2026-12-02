using System;
using OpenTK;
using OpenTK.Graphics.OpenGL;

namespace project
{
    public class HexagonalPyramid
    {
        private readonly Vector3[] _baseVertices;
        private readonly Vector3 _apex;

        public HexagonalPyramid(float radius = 1.0f, float height = 2.0f)
        {
            _baseVertices = new Vector3[6];
            float halfHeight = height / 2.0f;
            _apex = new Vector3(0.0f, halfHeight, 0.0f);

            for (int i = 0; i < 6; i++)
            {
                double rad = i * Math.PI / 3.0;
                float x = (float)(radius * Math.Cos(rad));
                float z = (float)(radius * Math.Sin(rad));
                _baseVertices[i] = new Vector3(x, -halfHeight, z);
            }
        }

        public void Draw()
        {
            GL.Enable(EnableCap.PolygonOffsetFill);
            GL.PolygonOffset(1.0f, 1.0f);

            DrawFaces();

            GL.Disable(EnableCap.PolygonOffsetFill);

            DrawEdges();
        }

        private void DrawFaces()
        {
            Vector3[] faceColors = new Vector3[]
            {
                new Vector3(0.90f, 0.22f, 0.21f),
                new Vector3(0.30f, 0.69f, 0.31f),
                new Vector3(0.13f, 0.59f, 0.95f),
                new Vector3(0.98f, 0.76f, 0.03f),
                new Vector3(0.61f, 0.15f, 0.69f),
                new Vector3(0.00f, 0.74f, 0.83f)
            };

            GL.Begin(PrimitiveType.Triangles);
            for (int i = 0; i < 6; i++)
            {
                int next = (i + 1) % 6;
                GL.Color3(faceColors[i]);
                GL.Vertex3(_apex);
                GL.Vertex3(_baseVertices[i]);
                GL.Vertex3(_baseVertices[next]);
            }
            GL.End();

            GL.Begin(PrimitiveType.Polygon);
            GL.Color3(0.95f, 0.45f, 0.15f);
            for (int i = 5; i >= 0; i--)
            {
                GL.Vertex3(_baseVertices[i]);
            }
            GL.End();
        }

        private void DrawEdges()
        {
            GL.LineWidth(1.5f);
            GL.Color3(0.1f, 0.1f, 0.1f);

            GL.Begin(PrimitiveType.Lines);
            for (int i = 0; i < 6; i++)
            {
                int next = (i + 1) % 6;
                GL.Vertex3(_baseVertices[i]);
                GL.Vertex3(_baseVertices[next]);

                GL.Vertex3(_apex);
                GL.Vertex3(_baseVertices[i]);
            }
            GL.End();
        }
    }
}